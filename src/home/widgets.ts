import { Players } from "./audio";
import { collection } from "./collection";
import { Notice, TFile, TFolder } from "obsidian";
import type PrismPlugin from "../../main";
import { sanitizeFileName } from "../util";
import { localDay, customDoc, type Memory, type Tile } from "./model";
import { action, line } from "./ui";

function days(n: number) {
	const today = new Date();
	return Array.from({ length: n }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 - n + i));
}
function message(el: HTMLElement, text: string) {
	el.createDiv({ cls: "ph-hint", text });
}
function noteLink(p: PrismPlugin, el: HTMLElement, file: TFile, title: string, icon: string, at?: number) {
	const b = action(
		el,
		title,
		icon,
		() => p.app.workspace.getLeaf("tab").openFile(file, at === undefined ? {} : { eState: { line: at } }),
		"ph-note"
	);
	b.title = file.path;
}
function chart(el: HTMLElement, rows: [string, number][]) {
	if (!rows.length) return message(el, "No numeric values yet. Edit the widget to choose a property or enter values.");
	const hi = Math.max(1, ...rows.map(([, n]) => Math.abs(n)));
	const plot = el.createDiv("ph-bars");
	for (const [name, n] of rows) {
		const col = plot.createDiv({ cls: "ph-col", attr: { title: name + " · " + n } });
		col.createSpan({ text: String(n) });
		col.createDiv(n < 0 ? "ph-bar ph-negative" : "ph-bar").setCssProps({ "--ph-bar": Math.max(1, (Math.abs(n) / hi) * 76) + "px" });
		col.createSpan({ text: name });
	}
}
export function drawWidget(
	p: PrismPlugin,
	el: HTMLElement,
	w: Tile,
	state: Memory,
	store: () => void,
	players?: Players
): (() => void) | undefined {
	const { vault, workspace, metadataCache } = p.app;
	const files = () =>
		vault
			.getMarkdownFiles()
			.filter((f) => !w.folder || f.path.startsWith(w.folder + "/"))
			.sort((a, b) => b.stat.mtime - a.stat.mtime);
	const target = w.target || 1;
	const big = (text: string) => el.createDiv({ cls: "ph-value", text });
	const folder = () => {
		if (w.folder && !(vault.getAbstractFileByPath(w.folder) instanceof TFolder))
			throw new Error("Choose an existing folder in widget settings.");
		return w.folder ? w.folder + "/" : "";
	};
	switch (w.kind) {
		case "spotify":
			if (p.spotify) return p.spotify.draw(el, w.id, w.showArtwork !== false);
			message(el, "Now playing works with the Spotify desktop app on macOS.");
			break;
		case "audio":
			(players ?? new Players()).draw(el, vault, w);
			break;
		case "calendar":
		case "countdown":
		case "writing":
		case "agenda":
		case "book":
		case "memory":
		case "spotlight":
			collection(p, el, w, state, store);
			break;
		case "recent":
			for (const file of files().slice(0, 4)) noteLink(p, el, file, file.basename, "file-text");
			if (!el.childElementCount) message(el, "No notes in this folder yet.");
			break;
		case "tasks": {
			let found = 0;
			for (const f of files()) {
				const tasks = metadataCache.getFileCache(f)?.listItems?.filter((item) => item.task === " ");
				if (!tasks?.length) continue;
				const slot = el.createDiv();
				const lines = tasks.slice(0, 4 - found).map((item) => item.position.start.line);
				void vault
					.cachedRead(f)
					.then((text) => {
						const src = text.split("\n");
						for (const n of lines) noteLink(p, slot, f, src[n]?.replace(/^.*?\[ \]\s*/, "") || f.basename, "circle", n);
					})
					.catch(() => message(slot, "Note unavailable."));
				found += lines.length;
				if (found >= 4) break;
			}
			if (!found) message(el, "All clear. Add a checkbox in any note to see it here.");
			break;
		}
		case "activity": {
			const counts = new Map<string, number>();
			for (const file of files()) {
				const key = localDay(new Date(file.stat.mtime));
				counts.set(key, (counts.get(key) ?? 0) + 1);
			}
			const dates = days(84);
			const grid = el.createDiv("ph-heat");
			for (const d of dates) {
				const n = counts.get(localDay(d)) ?? 0;
				grid.createSpan({ cls: "ph-level" + Math.min(n, 4), attr: { title: d.toLocaleDateString() + " · " + n } });
			}
			const total = dates.reduce((sum, d) => sum + (counts.get(localDay(d)) ?? 0), 0);
			message(el, total + " notes last edited in 12 weeks");
			break;
		}
		case "pins":
			for (const path of (w.text ?? "")
				.split("\n")
				.map((v) => v.trim())
				.filter(Boolean)) {
				const file = metadataCache.getFirstLinkpathDest(path, "");
				if (file?.extension === "md") noteLink(p, el, file, file.basename, "arrow-up-right");
				else message(el, "Missing note · " + path);
			}
			if (!el.childElementCount) message(el, "Edit this widget to choose notes.");
			break;
		case "habit": {
			const dates = days(7);
			const row = el.createDiv("ph-week");
			const caption = el.createDiv("ph-hint");
			const selected = new Set(state.days);
			const update = () => {
				caption.setText(dates.filter((d) => selected.has(localDay(d))).length + " of the last 7 days");
			};
			for (const d of dates) {
				const day = localDay(d);
				const cell = row.createDiv();
				cell.createSpan({ text: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
				const btn = action(cell, String(d.getDate()), "", () => {
					if (selected.has(day)) selected.delete(day);
					else selected.add(day);
					state.days = [...selected];
					btn.setAttribute("aria-pressed", String(selected.has(day)));
					update();
					store();
				});
				btn.setAttribute("aria-label", d.toLocaleDateString());
				btn.setAttribute("aria-pressed", String(selected.has(day)));
				btn.title = d.toLocaleDateString();
			}
			update();
			break;
		}
		case "counter": {
			const value = big("");
			const bar = el.createEl("progress");
			bar.max = target;
			const row = line(el);
			const show = () => {
				value.setText((state.count ?? 0) + " / " + target);
				bar.value = state.count ?? 0;
			};
			const set = (n: number) => {
				state.count = Math.max(0, n);
				show();
				store();
			};
			action(row, "Decrease", "minus", () => set((state.count ?? 0) - 1), "ph-icon");
			action(row, "Add one", "plus", () => set((state.count ?? 0) + 1), "mod-cta");
			action(row, "Reset", "rotate-ccw", () => set(0), "ph-icon");
			show();
			break;
		}
		case "timer": {
			const time = big("");
			const row = line(el);
			const remaining = () =>
				state.until ? Math.max(0, Math.ceil((state.until - Date.now()) / 1000)) : (state.remaining ?? target * 60);
			const toggle = action(
				row,
				"Start",
				"",
				() => {
					const s = remaining();
					if (state.until) {
						state.remaining = s;
						delete state.until;
					} else state.until = Date.now() + (s || target * 60) * 1000;
					tick();
					store();
				},
				"mod-cta"
			);
			action(
				row,
				"Reset",
				"rotate-ccw",
				() => {
					delete state.until;
					delete state.remaining;
					tick();
					store();
				},
				"ph-icon"
			);
			const tick = () => {
				const s = remaining();
				if (!s && state.until) {
					delete state.until;
					state.remaining = 0;
					store();
					new Notice(w.title + " finished");
				}
				time.setText(String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"));
				const label = state.until ? "Pause" : s && s !== target * 60 ? "Resume" : "Start";
				toggle.setText(label);
				toggle.setAttribute("aria-label", label);
				toggle.title = label;
			};
			tick();
			return tick;
		}
		case "clock": {
			const time = big("");
			const tick = () => time.setText(new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }));
			tick();
			message(el, new Date().toLocaleDateString(undefined, { dateStyle: "full" }));
			return tick;
		}
		case "daily": {
			const day = localDay(new Date());
			big(new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }));
			action(el, "Open daily note", "calendar-plus", async () => {
				const path = folder() + day + ".md";
				const f = vault.getAbstractFileByPath(path) ?? (await vault.create(path, "# " + day + "\n"));
				if (f instanceof TFile) await workspace.getLeaf("tab").openFile(f);
			});
			break;
		}
		case "capture":
		case "scratch": {
			const area = el.createEl("textarea", { attr: { "aria-label": w.title, placeholder: "Write something…" } });
			area.value = state.draft ?? "";
			area.oninput = () => {
				state.draft = area.value;
				store();
			};
			if (w.kind === "capture")
				action(el, "Save note", "plus", async () => {
					const text = area.value.trim();
					if (!text) return;
					folder();
					const name = sanitizeFileName(text.split("\n")[0].slice(0, 60)).replace(/^\.+/, "") || "Idea";
					const f = await vault.create(p.uniquePath(w.folder ?? "", name + ".md"), text + "\n");
					if (text === area.value.trim()) {
						area.value = "";
						state.draft = "";
						store();
					}
					new Notice("Saved " + f.path);
				});
			break;
		}
		case "quote":
			el.createDiv({ cls: "ph-quote", text: w.text });
			break;
		case "chart": {
			const rows: [string, number][] = [];
			if (w.property) {
				for (const f of files()) {
					const value: unknown = metadataCache.getFileCache(f)?.frontmatter?.[w.property];
					if (typeof value === "number" && Number.isFinite(value)) rows.unshift([f.basename, value]);
					if (rows.length === 10) break;
				}
			} else
				for (const pair of (w.text ?? "").split("\n").slice(0, 12)) {
					const [name, num] = pair.split(",");
					if (num?.trim() && Number.isFinite(+num)) rows.push([name, +num]);
				}
			chart(el, rows);
			break;
		}
		case "custom": {
			const frame = el.createEl("iframe", { attr: { sandbox: "allow-scripts", title: w.title, referrerpolicy: "no-referrer" } });
			frame.height = String(w.height);
			const theme = p.getTheme(el.ownerDocument);
			const accent = el.win.getComputedStyle(el).getPropertyValue("--ph-accent").trim();
			frame.srcdoc = customDoc(
				w.html ?? "",
				theme.dark,
				/^#[a-f0-9]{6}$/i.test(accent) ? accent : theme.vars["--interactive-accent"],
				theme,
				w.controls
			);
			break;
		}
	}
	return undefined;
}
