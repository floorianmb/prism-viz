import { renameBoard } from "./paths";
import { Players, audioFile } from "./audio";
import { editTile } from "./editor";
import { LinkedView } from "./linked";
import { communityNotes, readNote } from "./community";
import { reviewNote } from "./noteDialog";
import { ItemView, Menu, Notice, TFile, WorkspaceLeaf, setIcon } from "obsidian";
import type PrismPlugin from "../../main";
import { sanitizeFileName } from "../util";
import {
	additions,
	agentBrief,
	cleanWidget,
	isKind,
	localDay,
	maxBytes,
	maxSaved,
	pack,
	palettes,
	preset,
	readPack,
	reorder,
	sameBoard,
	startBoard,
	templates,
	tile,
	type Board,
	type Kind,
	type Memory,
	type Pack,
	type Tile,
	type Widget,
} from "./model";
import { action, confirmDialog, copyPrompt, dialog, field, line, picker, safe, select, footer, sourceDetails } from "./ui";
import { drawWidget, type Store } from "./widgets";

export const HOME_VIEW = "prism-home";
type Drag = { from: number } | { add: Widget };
// Saving a widget can also clear its saved activity (new book, new timer length). Undo restores both.
type Step = { board: Board; memory?: { id: string; value?: Memory } };
type Typing = { id: string; draft: string; start: number | null; end: number | null };
// Cards that list vault content and are redrawn when notes change.
const vaultKinds = ["recent", "tasks", "activity", "chart", "pins", "agenda", "calendar", "memory", "writing", "spotlight"];
export class HomeView extends ItemView {
	private players = new Players();
	private linked: LinkedView[] = [];
	private edit = false;
	private browsing = false;
	private history: Step[] = [];
	// Renames seen while a widget editor is open, applied to what it saves.
	private renames: [string, string, boolean][] = [];
	private editing = 0;
	// Vault changes arrived while Home was hidden or a card had focus.
	private stale = false;
	private drag?: Drag;
	private ticks: (() => void)[] = [];
	private pending?: number;
	private refresh?: number;
	private category = "All";
	private query = "";
	private day = localDay(new Date());
	constructor(
		leaf: WorkspaceLeaf,
		private p: PrismPlugin
	) {
		super(leaf);
	}
	getViewType() {
		return HOME_VIEW;
	}
	getDisplayText() {
		return "Prism home";
	}
	getIcon() {
		return "house";
	}
	private get board() {
		return (this.p.settings.home ??= startBoard());
	}
	private get memory() {
		return (this.p.settings.homeMemory ??= {});
	}
	async onOpen() {
		this.contentEl.addClass("ph-root");
		this.registerEvent(
			this.app.workspace.on("css-change", () => {
				if (!this.p.settings.themeSync) return;
				for (const t of this.board.tiles)
					if (t.kind === "custom") {
						const slot = this.contentEl.querySelector<HTMLElement>('[data-tile="' + t.id + '"] .ph-body');
						if (slot) this.fill(slot, t, {}, () => {});
					}
			})
		);
		this.draw();
		const win = this.contentEl.win;
		// registerInterval clears in the main window; a Home tab in a popout needs its own window's clearInterval.
		const clock = win.setInterval(() => {
			const day = localDay(new Date());
			if (this.day !== day) {
				this.day = day;
				this.draw();
			}
			for (const tick of this.ticks) tick();
		}, 500);
		this.register(() => win.clearInterval(clock));
		const changed = () => {
			win.clearTimeout(this.refresh);
			this.refresh = win.setTimeout(() => this.refreshVault(), 650);
		};
		this.registerEvent(this.app.metadataCache.on("changed", changed));
		// Catch up on vault changes once Home is visible again or focus has left the card that kept them back.
		const resume = () => {
			if (this.stale) changed();
		};
		this.registerEvent(this.app.workspace.on("active-leaf-change", resume));
		this.registerEvent(this.app.workspace.on("layout-change", resume));
		this.registerDomEvent(this.contentEl, "focusout", resume);
		const refreshMedia = (file: import("obsidian").TAbstractFile, oldPath?: string) => {
			if (!(file instanceof TFile) || (!audioFile(file.extension) && !audioFile(oldPath?.split(".").pop() ?? ""))) return;
			// Keep the loaded track's path in step so a renamed file keeps playing.
			if (oldPath) this.players.rename(oldPath, file.path);
			for (const t of this.board.tiles)
				if (t.kind === "audio") {
					const body = this.contentEl.querySelector<HTMLElement>('[data-tile="' + t.id + '"] .ph-body');
					if (body) {
						body.empty();
						this.players.draw(body, this.app.vault, t);
					}
				}
		};
		this.registerEvent(this.app.vault.on("create", refreshMedia));
		this.registerEvent(this.app.vault.on("rename", refreshMedia));
		this.registerEvent(this.app.vault.on("delete", refreshMedia));
		this.registerEvent(this.app.vault.on("delete", changed));
		this.registerEvent(this.app.vault.on("rename", changed));
		this.register(() => {
			win.clearTimeout(this.refresh);
			win.clearTimeout(this.pending);
		});
	}
	onResize() {
		if (this.stale) this.refreshVault();
	}
	private refreshVault() {
		if (!this.contentEl.isShown()) {
			this.stale = true;
			return;
		}
		this.stale = false;
		for (const view of this.linked) void view.update();
		const focus = this.contentEl.doc.activeElement;
		for (const t of this.board.tiles)
			if (vaultKinds.includes(t.kind)) {
				const el = this.contentEl.querySelector<HTMLElement>('[data-tile="' + t.id + '"] .ph-body');
				// Replacing the content under the keyboard focus would drop the reader's place.
				if (el?.contains(focus)) this.stale = true;
				else if (el) this.fill(el, t);
			}
	}
	/** Draws one card's content. A failing card shows why and leaves the others intact. */
	private fill(el: HTMLElement, t: Tile, state = (this.memory[t.id] ??= {}), store: Store = this.store) {
		el.empty();
		try {
			return drawWidget(this.p, el, t, state, store, this.players);
		} catch (e) {
			el.empty();
			el.createDiv({ cls: "ph-hint", text: "This widget could not be shown. " + (e instanceof Error ? e.message : "") });
		}
	}
	followRename(from: string, to: string, folder: boolean, redraw: boolean) {
		this.history = this.history.map((step) => ({ ...step, board: renameBoard(step.board, from, to, folder, this.resolves) }));
		if (this.editing) this.renames.push([from, to, folder]);
		if (redraw) this.draw();
	}
	/** After a rename, a bare shortcut name pointed to the moved note if it no longer finds one. */
	readonly resolves = (name: string) => !!this.app.metadataCache.getFirstLinkpathDest(name, "");
	/** The scratch or capture text the reader is typing now, kept when settings arrive from another device. */
	typing(): Typing | undefined {
		const active = this.contentEl.doc.activeElement;
		if (!active?.instanceOf(HTMLTextAreaElement) || !this.contentEl.contains(active)) return;
		const id = active.closest<HTMLElement>("[data-tile]")?.dataset.tile;
		return id ? { id, draft: active.value, start: active.selectionStart, end: active.selectionEnd } : undefined;
	}
	/** Settings changed on disk. Undo steps describe the replaced board, so they go. */
	reload(typing?: Typing) {
		this.history = [];
		this.renames = [];
		if (typing && this.board.tiles.some((t) => t.id === typing.id)) {
			const memory = (this.memory[typing.id] ??= {});
			if (memory.draft !== typing.draft) {
				memory.draft = typing.draft;
				this.save(1200);
			}
		}
		this.draw();
		if (!typing) return;
		const area = this.contentEl.querySelector<HTMLTextAreaElement>('[data-tile="' + typing.id + '"] textarea');
		area?.focus();
		area?.setSelectionRange(typing.start, typing.end);
	}
	async onClose() {
		this.players.retain(new Set());
		this.contentEl.win.clearTimeout(this.pending);
		this.ticks = [];
		this.p.spotify?.clear();
		await this.p.saveSettings();
	}
	private save(delay = 200) {
		const win = this.contentEl.win;
		win.clearTimeout(this.pending);
		this.pending = win.setTimeout(() => {
			this.pending = undefined;
			void safe(() => this.p.saveSettings());
		}, delay);
	}
	// Typing waits for a pause; leaving the field writes what is still waiting.
	private readonly store: Store = (mode) => {
		if (mode !== "flush") return this.save(mode === "draft" ? 1200 : 200);
		if (this.pending === undefined) return;
		this.contentEl.win.clearTimeout(this.pending);
		this.pending = undefined;
		void safe(() => this.p.saveSettings());
	};
	private change(changes: Partial<Board>, memory?: Step["memory"]) {
		const next = { ...this.board, ...changes };
		if (next.tiles.length > 36) throw new Error("A dashboard holds up to 36 widgets.");
		if (!memory && sameBoard(next, this.board)) return;
		this.history.push({ board: this.board, memory });
		if (this.history.length > 25) this.history.shift();
		if (!next.tiles.some((t) => t.kind === "spotify")) this.p.spotify?.clear();
		this.p.settings.home = next;
		const ids = new Set([...this.history.map((step) => step.board), next].flatMap((b) => b.tiles.map((t) => t.id)));
		for (const id of Object.keys(this.memory)) if (!ids.has(id)) delete this.memory[id];
		this.save();
		this.draw();
	}
	add(w: Widget, index = this.board.tiles.length) {
		const t = tile(w);
		const next = this.board.tiles.slice();
		if (this.browsing && this.contentEl.clientWidth < 585) this.browsing = false;
		next.splice(index, 0, t);
		if (t.kind === "spotify" && next.length <= 36) this.p.spotify?.enable(t.id);
		this.change({ tiles: next });
		this.contentEl.querySelector('[data-tile="' + t.id + '"]')?.scrollIntoView({ block: "nearest" });
	}
	private draggable(el: HTMLElement, value: Drag) {
		el.draggable = true;
		el.ondragstart = (e) => {
			this.drag = value;
			if (e.dataTransfer) {
				e.dataTransfer.effectAllowed = "move";
				e.dataTransfer.setData("application/x-prism-home", "widget");
			}
			el.addClass("ph-moving");
		};
		el.ondragend = () => {
			this.drag = undefined;
			el.removeClass("ph-moving");
			this.contentEl.querySelectorAll(".ph-over").forEach((n) => n.removeClass("ph-over"));
		};
	}
	private drop(el: HTMLElement, index: number) {
		el.ondragover = (e) => {
			if (this.drag) {
				e.preventDefault();
				el.addClass("ph-over");
			}
		};
		el.ondragleave = (e) => {
			if (!el.contains(e.relatedTarget as Node | null)) el.removeClass("ph-over");
		};
		el.ondrop = (e) => {
			const d = this.drag;
			if (!d) return;
			this.drag = undefined;
			e.preventDefault();
			el.removeClass("ph-over");
			void safe(() => {
				if ("add" in d) this.add(d.add, index);
				else this.change({ tiles: reorder(this.board.tiles, d.from, Math.min(index, this.board.tiles.length - 1)) });
			});
		};
	}
	showLibrary() {
		this.edit = this.browsing = true;
		this.draw();
	}
	private draw() {
		const root = this.contentEl;
		const top = root.querySelector(".ph-main")?.scrollTop ?? 0;
		const shelfTop = root.querySelector(".ph-catalog")?.scrollTop ?? 0;
		for (const v of this.linked) this.removeChild(v);
		this.linked = [];
		root.empty();
		this.ticks = [];
		const b = this.board;
		this.players.retain(new Set(b.tiles.filter((t) => t.kind === "audio").map((t) => t.id)));
		root.dataset.palette = b.palette;
		const main = root.createDiv("ph-main");
		const page = main.createDiv("ph-page");
		const hero = page.createDiv("ph-hero");
		const cover = b.cover && this.app.vault.getAbstractFileByPath(b.cover);
		if (cover instanceof TFile)
			hero.createEl("img", { cls: "ph-cover", attr: { src: this.app.vault.getResourcePath(cover), alt: "" } });
		else landscape(hero);
		const tools = line(hero);
		if (this.edit) {
			action(
				tools,
				"Undo",
				"undo-2",
				() => {
					const step = this.history.pop();
					if (step) {
						const previous = step.board;
						if (!previous.tiles.some((t) => t.kind === "spotify")) this.p.spotify?.clear();
						if (step.memory?.value) this.memory[step.memory.id] = step.memory.value;
						this.p.settings.home = previous;
						this.save();
						this.draw();
					}
				},
				"ph-icon"
			).disabled = !this.history.length;
			action(tools, "Appearance", "palette", () => this.appearance(), "ph-icon");
			// Cards from a newer Prism cannot be validated here, so they stay out of packages.
			const shared = b.tiles.filter((t) => isKind(t.kind));
			action(tools, "Share dashboard", "share-2", () => this.share(pack(b.title, shared, b.palette)), "ph-icon").disabled =
				!shared.length;
		}
		if (!this.browsing)
			action(tools, "Widgets", "plus", () => {
				this.showLibrary();
			});
		action(
			tools,
			this.edit ? "Done" : "Edit",
			this.edit ? "check" : "pencil",
			() => {
				this.edit = !this.edit;
				this.browsing = false;
				this.draw();
			},
			"ph-primary"
		);
		const group = hero.createDiv("ph-title");
		group.createDiv({ text: new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }) });
		group.createEl("h1", { text: b.title });
		const grid = page.createDiv("ph-grid");
		b.tiles.forEach((t, index) => {
			const known = isKind(t.kind);
			const card = grid.createDiv({ cls: "ph-card ph-span" + (known ? t.span : 3) });
			card.dataset.tile = t.id;
			card.dataset.kind = t.kind;
			card.dataset.color = t.color;
			const head = line(card);
			if (this.edit) {
				const grip = action(
					head,
					"Move widget",
					"grip-vertical",
					() => new Notice("Drag to move, or use the arrow keys."),
					"ph-icon ph-grip"
				);
				this.draggable(grip, { from: index });
				grip.onkeydown = (e) => {
					const delta = ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : 0;
					if (delta) {
						e.preventDefault();
						this.change({ tiles: reorder(b.tiles, index, index + delta) });
						root.querySelector<HTMLElement>('[data-tile="' + t.id + '"] .ph-grip')?.focus();
					}
				};
				this.drop(card, index);
			} else setIcon(head.createSpan("ph-symbol"), known ? templates[t.kind][1] : "package-x");
			head.createDiv({ cls: "ph-name", text: String(t.title), attr: { title: String(t.title) } });
			if (known) action(head, "Edit widget", "sliders-horizontal", () => this.editWidget(t), "ph-icon ph-edit");
			const more = action(head, "Widget options", "ellipsis", () => {}, "ph-icon");
			more.onclick = (e) => {
				const menu = new Menu();
				const item = (title: string, icon: string, run: () => unknown) =>
					menu.addItem((i) =>
						i
							.setTitle(title)
							.setIcon(icon)
							.onClick(() => void safe(run))
					);
				if (known) {
					item("Edit widget", "sliders-horizontal", () => this.editWidget(t));
					item("Remix with agent", "bot", () => this.agent(t));
					item("Export widget", "download", () => this.share(pack(t.title, [t])));
					menu.addSeparator();
					item("Duplicate", "copy", () => this.add(cleanWidget(t), index + 1));
				}
				if (index) item("Move earlier", "arrow-left", () => this.change({ tiles: reorder(b.tiles, index, index - 1) }));
				if (index < b.tiles.length - 1)
					item("Move later", "arrow-right", () => this.change({ tiles: reorder(b.tiles, index, index + 1) }));
				menu.addSeparator();
				item("Remove", "trash", () => {
					this.edit = true;
					this.change({ tiles: b.tiles.filter((v) => v !== t) });
				});
				menu.showAtMouseEvent(e);
			};
			const body = card.createDiv("ph-body");
			// Keep the card and its settings untouched; Remove still works from the menu.
			if (!known) {
				body.createDiv({ cls: "ph-hint", text: "This widget needs a newer version of Prism." });
				return;
			}
			if (t.kind === "linked") {
				this.linked.push(this.addChild(new LinkedView(this.p, body, t)));
				return;
			}
			const tick = this.fill(body, t);
			if (tick) this.ticks.push(tick);
		});
		if (this.edit || !b.tiles.length) {
			const end = action(grid, "Add widget", "plus", () => this.showLibrary(), "ph-add");
			this.drop(end, b.tiles.length);
		}
		if (this.browsing) this.library(root.createDiv("ph-shelf"));
		main.scrollTop = top;
		const shelf = root.querySelector(".ph-catalog");
		if (shelf) shelf.scrollTop = shelfTop;
	}
	private appearance() {
		const m = dialog(this.app, "Customize home", false, "palette");
		m.modalEl.dataset.palette = this.board.palette;
		const el = m.contentEl;
		const banner = el.createDiv("ph-hero ph-mini");
		const name = field(el, "Dashboard title", this.board.title);
		name.maxLength = 80;
		const palette = select(el, "Colors", palettes, this.board.palette, (v) => {
			m.modalEl.dataset.palette = v;
		});
		const images = () =>
			this.app.vault
				.getFiles()
				.filter((f) => /^(png|jpe?g|webp|avif)$/i.test(f.extension))
				.map((f) => f.path)
				.sort();
		const cover = picker(this.app, el, "Cover", this.board.cover ?? "", "Landscape", images, () => preview());
		const preview = () => {
			banner.empty();
			const image = this.app.vault.getAbstractFileByPath(cover.value);
			if (image instanceof TFile)
				banner.createEl("img", { cls: "ph-cover", attr: { src: this.app.vault.getResourcePath(image), alt: "" } });
			else landscape(banner);
			banner.createDiv("ph-title").createEl("h1", { text: name.value || "My day" });
		};
		preview();
		name.oninput = preview;
		const label = el.createEl("label", { cls: "ph-line" });
		const check = label.createEl("input", { type: "checkbox" });
		label.createSpan({ text: "Open Home on startup" });
		check.checked = !!this.p.settings.openHome;
		action(
			footer(m).bar,
			"Save",
			"check",
			() => {
				this.p.settings.openHome = check.checked;
				this.save();
				this.change({
					title: name.value.trim() || "My day",
					palette: palette.value,
					cover: cover.value || undefined,
				});
				m.close();
			},
			"mod-cta"
		);
		m.onClose = () => {
			this.contentEl.dataset.palette = this.board.palette;
		};
	}
	private editWidget(w: Tile) {
		const seen = this.renames.length;
		this.editing++;
		editTile(this.p, w, this.memory[w.id] ?? {}, this.board.palette, {
			save: (updated) => {
				// The board may have changed while the dialog was open: a rename, an undo or a sync.
				if (!this.board.tiles.some((t) => t.id === w.id)) throw new Error("This widget is no longer on the dashboard.");
				let tile: Tile = { ...updated, id: w.id };
				for (const [from, to, folder] of this.renames.slice(seen))
					tile = renameBoard({ ...this.board, tiles: [tile] }, from, to, folder, this.resolves).tiles[0];
				let memory: Step["memory"];
				if ((w.kind === "timer" && updated.target !== w.target) || (w.kind === "book" && w.text !== updated.text)) {
					memory = { id: w.id, value: this.memory[w.id] };
					this.memory[w.id] = {};
				}
				this.change({ tiles: this.board.tiles.map((t) => (t.id === w.id ? tile : t)) }, memory);
			},
			closed: () => {
				if (!--this.editing) this.renames = [];
			},
			share: (v) => this.share(pack(v.title, [v])),
			agent: (v) => this.agent(v),
		});
	}
	private agent(w?: Widget) {
		const m = dialog(this.app, w ? "Remix with agent" : "Build with an agent", false, "bot");
		const el = m.contentEl;
		const idea = field(el, "What should the widget do?", "", true);
		idea.placeholder = "A study deck that flips when I click a card…";
		el.createEl("p", {
			text: "Paste the prompt into your agent. Import the .prism.json file it creates here. The prompt includes the template, including any code or paths, and excludes saved activity.",
		});
		action(
			footer(m).bar,
			"Copy prompt",
			"copy",
			async () => {
				await copyPrompt(agentBrief(idea.value, w));
				m.close();
			},
			"mod-cta"
		);
	}
	private share(data: Pack) {
		const json = JSON.stringify(data, null, 2);
		readPack(json);
		const m = dialog(this.app, "Share " + data.title, false, "share-2");
		const el = m.contentEl;
		el.createEl("p", {
			text: "Check the configuration below for personal text, code and paths. Saved activity, drafts, cover images and note contents are excluded.",
		});
		sourceDetails(el, "Package contents", json);
		action(
			footer(m).bar,
			"Save package to vault",
			"download",
			async () => {
				const name = sanitizeFileName(data.title).replace(/^\.+/, "") || "Home";
				const path = this.p.uniquePath("", name + ".prism.json");
				await this.app.vault.create(path, json);
				m.close();
				new Notice("Saved " + path);
			},
			"mod-cta"
		);
	}
	// install: keep a copy in the collection. Packages from vault files stay in their file instead.
	private review(data: Pack, install: boolean) {
		const m = dialog(this.app, data.title, false, "package");
		const el = m.contentEl;
		el.createEl("p", { text: data.widgets.map((w) => w.title).join(" · ") });
		if (data.widgets.some((w) => w.kind === "custom"))
			el.createEl("p", {
				cls: "ph-warning",
				text: "Includes executable HTML. Scripts run in a sandbox when added. Only continue if you trust the author and have checked the code.",
			});
		sourceDetails(
			el,
			"Configuration and code",
			JSON.stringify(data, null, 2),
			data.widgets.some((w) => w.kind === "custom")
		);
		const { bar: row, extra } = footer(m);
		const apply = (replace: boolean) => {
			const added = data.widgets.map(tile);
			this.change(
				replace
					? { tiles: added, title: data.title, palette: data.palette, cover: undefined }
					: { tiles: [...this.board.tiles, ...added] }
			);
			if (install) {
				const saved = (this.p.settings.homePacks ??= []);
				const kept = saved.some((v) => JSON.stringify(v) === JSON.stringify(data));
				if (!kept && saved.length >= maxSaved)
					new Notice("Added. Your collection holds up to " + maxSaved + " packages, so this one was not kept there.");
				else if (!kept) saved.push(data);
				this.save();
				this.category = "Community";
				this.query = "";
				this.draw();
			}
			m.close();
		};
		action(row, install ? "Import and add" : "Add to home", "plus", () => apply(false), "mod-cta");
		if (data.widgets.length > 1) action(extra, "Replace layout", "layout-dashboard", () => apply(true));
	}
	private importJson(json: string, fromVault = false) {
		const raw: unknown = JSON.parse(json);
		if (raw && typeof raw === "object" && "format" in raw && raw.format === "prism-note/1") reviewNote(this.p, readNote(json));
		else this.review(readPack(json), !fromVault);
	}
	private preview(kind: Kind) {
		const sample = tile(preset(kind));
		const m = dialog(this.app, sample.title, false, templates[kind][1]);
		const el = m.contentEl;
		m.modalEl.dataset.palette = this.board.palette;
		const card = el.createDiv("ph-card");
		card.dataset.kind = kind;
		card.dataset.color = sample.color;
		const body = card.createDiv("ph-body");
		body.inert = true;
		if (kind === "pins")
			sample.text = this.app.vault
				.getMarkdownFiles()
				.slice(0, 3)
				.map((f) => f.path)
				.join("\n");
		if (kind === "linked")
			body.createDiv({
				cls: "ph-hint",
				text: "In a note, choose Edit in Studio → Pin saved view. Or add this widget and select a source note.",
			});
		else drawWidget(this.p, body, sample, { days: [localDay(new Date())], count: 3 }, () => {});
		el.createEl("p", { text: templates[kind][2] });
		action(
			footer(m).bar,
			"Add to home",
			"plus",
			() => {
				this.add(preset(kind));
				m.close();
			},
			"mod-cta"
		);
	}
	private library(el: HTMLElement) {
		const top = line(el);
		top.createEl("strong", { text: "Widgets" });
		action(
			top,
			"Close widgets",
			"x",
			() => {
				this.browsing = false;
				this.draw();
			},
			"ph-icon"
		);
		const search = el.createEl("input", { type: "search", attr: { placeholder: "Search widgets", "aria-label": "Search widgets" } });
		search.value = this.query;
		const buttons = line(el);
		buttons.addClass("ph-filters");
		const actions = line(el);
		actions.addClass("ph-library-actions");
		action(actions, "Ask agent", "bot", () => this.agent());
		const file = el.createEl("input", { type: "file", attr: { accept: ".json" } });
		file.hide();
		file.onchange = () =>
			void safe(async () => {
				const picked = file.files?.[0];
				file.value = "";
				if (!picked) return;
				if (picked.size > maxBytes) throw new Error("Maximum package size is 512 KB.");
				this.importJson(await picked.text());
			});
		action(actions, "Import", "upload", () => file.click());
		const list = el.createDiv("ph-catalog");
		const hint = el.createDiv({ cls: "ph-hint ph-footnote", text: "Click to add or drag onto a card." });
		const refresh = () => {
			buttons.empty();
			list.empty();
			hint.setText(this.category === "Community" ? "Review a template before adding it." : "Click to add or drag onto a card.");
			for (const cat of ["All", "New", "Vault", "Focus", "Data", "Community"]) {
				const btn = action(
					buttons,
					cat,
					"",
					() => {
						this.category = cat;
						this.query = search.value = "";
						refresh();
					},
					"ph-filter"
				);
				btn.setAttribute("aria-pressed", String(this.category === cat));
			}
			const match = (s: string) => s.toLowerCase().includes(this.query.trim().toLowerCase());
			if (this.category === "Community") {
				list.createEl("p", {
					cls: "ph-hint",
					text: "Local collection · exchange .prism.json files. Try a starter layout or import a package.",
				});
				for (const note of communityNotes.filter((n) => match(n.title))) {
					const entry = list.createDiv("ph-entry");
					action(entry, note.title, "file-chart-column", () => reviewNote(this.p, note), "ph-note");
					entry.createDiv({ cls: "ph-hint", text: "Interactive note · " + note.views.map((v) => v.spec.title).join(" · ") });
				}
				const starter = (name: string, kinds: Kind[], palette: string) => pack(name, kinds.map(preset), palette);
				const entries = [
					...(this.p.settings.homePacks ?? []),
					starter("Day planner", ["calendar", "agenda", "writing", "countdown", "memory", "spotlight"], "Indigo"),
					starter("Deep work", ["timer", "scratch", "tasks", "capture", "habit"], "Evergreen"),
					starter("Reading room", ["habit", "chart", "counter", "pins"], "Apricot"),
				];
				for (const data of entries.filter((v) => match(v.title))) {
					const entry = list.createDiv("ph-entry");
					action(entry, data.title, "package", () => this.review(data, false), "ph-note");
					entry.createDiv({ cls: "ph-hint", text: data.widgets.map((w) => w.title).join(" · ") });
					if (this.p.settings.homePacks?.includes(data))
						action(entry, "Remove from collection", "trash", async () => {
							const ok = await confirmDialog(
								this.app,
								"Remove " + data.title + "?",
								"The package leaves your collection. Widgets already on Home stay. Export it first if you want to keep a copy.",
								"Remove"
							);
							if (!ok) return;
							this.p.settings.homePacks = this.p.settings.homePacks?.filter((d) => d !== data);
							this.save();
							refresh();
						});
				}
				const files = this.app.vault.getFiles().filter((f) => f.name.endsWith(".prism.json") && match(f.path));
				if (files.length) list.createEl("strong", { text: "In this vault" });
				for (const f of files)
					action(
						list,
						f.name,
						"file-json",
						async () => {
							if (f.stat.size > maxBytes) throw new Error("Maximum package size is 512 KB.");
							this.importJson(await this.app.vault.read(f), true);
						},
						"ph-note"
					);
			} else
				for (const kind of Object.keys(templates) as Kind[]) {
					if (kind === "spotify" && !this.p.spotify) continue;
					const [title, icon, desc, cat] = templates[kind];
					if (
						(this.category === "New" ? !(kind in additions) : this.category !== "All" && this.category !== cat) ||
						!match([kind, title, desc].join(" "))
					)
						continue;
					const entry = list.createDiv("ph-entry");
					const row = line(entry);
					const btn = action(row, title, icon, () => this.add(preset(kind)), "ph-note");
					action(row, "Preview " + title, "eye", () => this.preview(kind), "ph-icon");
					setIcon(btn.createSpan(), "plus");
					entry.createDiv({ cls: "ph-hint", text: desc });
					this.draggable(entry, { add: preset(kind) });
				}
			if (!list.childElementCount) list.createEl("p", { text: "No matches. Try another word or ask an agent." });
		};
		search.oninput = () => {
			this.query = search.value;
			refresh();
		};
		refresh();
	}
}

function landscape(el: HTMLElement) {
	const svg = el.createSvg("svg", {
		cls: "ph-scene",
		attr: { viewBox: "0 0 1100 226", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" },
	});
	for (let i = 0; i < 42; i++)
		svg.createSvg("circle", {
			attr: { cx: (i * 137) % 1090, cy: 8 + ((i * i * 13) % 110), r: i % 4 === 0 ? 1.3 : 0.7, fill: "#fff", opacity: 0.55 },
		});
	for (const [r, opacity] of [
		[85, 0.07],
		[65, 0.12],
		[43, 1],
	])
		svg.createSvg("circle", { attr: { cx: 755, cy: 118, r, fill: "#fff2cf", opacity } });
	const ridges = [
		"M0 118L152 84 272 134 404 92 519 130 612 81 680 126 768 151 854 107 902 119 1000 65 1100 122",
		"M0 85L145 126 238 116 315 144 402 113 510 155 598 138 696 160 796 149 914 98 956 102 1100 46",
		"M0 122L144 158 275 135 382 160 461 145 576 171 742 182 836 156 907 158 990 129 1100 90",
		"M0 141Q116 117 250 172T568 195L776 218Q842 179 920 174T1100 129",
	];
	ridges.forEach((d, i) => svg.createSvg("path", { attr: { d: d + "V226H0Z", fill: "var(--ridge)", opacity: 0.27 + i * 0.18 } }));
	for (let i = 0; i < 74; i++) {
		const x = 836 + i * 3.7,
			y = 200 - (x - 836) * 0.22 + 5 * Math.sin(i / 9),
			s = 0.42 + Math.sin(i * 17) * 0.21;
		svg.createSvg("path", {
			attr: {
				d: "M0 0l-10 0 6-14h-4l5-12h-3l6-20 6 20h-3l5 12h-4l6 14Z",
				transform: "translate(" + x + " " + y + ") scale(" + s + ")",
				fill: "var(--ridge)",
			},
		});
	}
}
