import { TFolder, setIcon } from "obsidian";
import type PrismPlugin from "../../main";
import { LinkedView } from "./linked";
import { cleanWidget, colors, hasFolder, targetLimit, templates, type Tile, type Widget, type Memory } from "./model";
import { drawWidget } from "./widgets";
import { action, chooseFrom, choiceButtons, dialog, disclosure, field, footer, line, picker, select } from "./ui";
import type { Controls } from "./theme";

type EditActions = {
	save: (widget: Widget) => void;
	share: (widget: Widget) => void;
	agent: (widget: Widget) => void;
	closed?: () => void;
};
const widths = ["Small", "Medium", "Full"];
export function editTile(p: PrismPlugin, w: Tile, memory: Memory, palette: string, actions: EditActions) {
	const m = dialog(p.app, "Edit widget", false, templates[w.kind][1]);
	m.modalEl.addClass("ph-widget-editor");
	m.modalEl.dataset.palette = palette;
	const layout = m.contentEl.createDiv("ph-editor");
	const left = layout.createDiv("ph-sample");
	const caption = line(left);
	caption.createSpan({ cls: "ph-caption", text: "Preview" });
	const widthInfo = caption.createSpan("ph-hint");
	const card = left.createDiv("ph-card");
	card.dataset.kind = w.kind;
	const head = line(card);
	setIcon(head.createSpan("ph-symbol"), templates[w.kind][1]);
	const label = head.createDiv("ph-name");
	const body = card.createDiv("ph-body");
	body.inert = true;
	const explanation = left.createDiv({ cls: "ph-hint", text: templates[w.kind][2] });
	const el = layout.createDiv("ph-stack");
	const name = field(el, "Title", w.title);
	name.maxLength = 80;
	let span = w.span,
		color = w.color;
	const date = w.kind === "countdown" ? (field(el, "Event date", w.date ?? "") as HTMLInputElement) : undefined;
	if (date) {
		date.type = "date";
		date.min = "1000-01-01";
		date.max = "9999-12-31";
		date.required = true;
	}
	const book = w.kind === "book" ? field(el, "Book title", w.text ?? "") : undefined;
	if (book) {
		book.maxLength = 120;
		book.placeholder = "Enter a book title";
	}
	const targetLabels: Partial<Record<Widget["kind"], string>> = {
		timer: "Duration in minutes",
		book: "Total pages",
		writing: "Word goal",
		agenda: "Days ahead",
	};
	const target = w.target ? (field(el, targetLabels[w.kind] ?? "Goal", String(w.target)) as HTMLInputElement) : undefined;
	if (target) {
		target.type = "number";
		target.min = "1";
		target.max = String(targetLimit(w.kind));
		target.required = true;
		if (w.kind === "timer") {
			const presets = line(el);
			presets.addClass("ph-presets");
			for (const n of [5, 15, 25, 45, 60])
				action(
					presets,
					n + " min",
					"",
					() => {
						target.value = String(n);
						refresh();
					},
					"ph-quiet"
				);
		}
	}
	const defaultFolder = ["daily", "capture", "writing", "calendar"].includes(w.kind) ? "Vault root" : "All folders";
	const folder = hasFolder(w.kind)
		? select(
				el,
				"Folder",
				[
					...new Set([
						defaultFolder,
						...(w.folder ? [w.folder] : []),
						...p.app.vault
							.getAllLoadedFiles()
							.filter((f) => f instanceof TFolder && !f.isRoot())
							.map((f) => f.path)
							.sort(),
					]),
				],
				w.folder || defaultFolder
			)
		: undefined;
	const sourceDefault = w.kind === "writing" ? "Today’s note" : w.kind === "spotlight" ? "Random note" : "No note";
	const paths = () =>
		p.app.vault
			.getMarkdownFiles()
			.map((f) => f.path)
			.sort();
	const note = ["linked", "spotlight", "writing"].includes(w.kind)
		? picker(p.app, el, "Source note", w.note ?? "", sourceDefault, paths, () => {
				if (anchor) anchor.value = "";
				if (block) block.value = "1";
				refresh();
			}, w.kind === "linked" ? "Clear note" : undefined)
		: undefined;
	const block = w.kind === "linked" ? (field(el, "View number in the note", String(w.block ?? 1)) as HTMLInputElement) : undefined;
	if (block) {
		block.type = "number";
		block.min = "1";
		block.required = true;
	}
	const property = w.kind === "chart" ? field(el, "Numeric property (optional)", w.property ?? "") : undefined;
	if (property) property.placeholder = "Leave blank to use the values below";
	const text = ["pins", "quote", "chart"].includes(w.kind)
		? field(
				el,
				w.kind === "pins" ? "Notes, one per line" : w.kind === "chart" ? "Label, value per line" : "Message",
				w.text ?? "",
				true
			)
		: undefined;
	if (w.kind === "pins" && text)
		action(el, "Add a note", "plus", () =>
			chooseFrom(p.app, paths(), "Add a note", (v) => {
				text.value = [text.value.trimEnd(), v].filter(Boolean).join("\n");
				refresh();
			})
		);
	let artwork: HTMLInputElement | undefined;
	if (w.kind === "spotify") {
		const row = el.createEl("label", { cls: "ph-line" });
		artwork = row.createEl("input", { type: "checkbox" });
		artwork.checked = w.showArtwork !== false;
		row.createSpan({ text: "Load album covers from Spotify" });
	}
	let daily: HTMLInputElement | undefined;
	if (w.kind === "counter") {
		const row = el.createEl("label", { cls: "ph-line" });
		daily = row.createEl("input", { type: "checkbox" });
		daily.checked = w.daily !== false;
		row.createSpan({ text: "Start over each day" });
	}
	const controls: Controls = {};
	for (const [id, control] of Object.entries(w.controls ?? {})) {
		const value = control.value;
		controls[id] = { ...control };
		if (typeof value === "boolean") {
			const l = el.createEl("label", { cls: "ph-line" });
			const input = l.createEl("input", { type: "checkbox" });
			input.checked = value;
			l.createSpan({ text: control.label });
			input.oninput = () => {
				controls[id].value = input.checked;
			};
		} else {
			const input = field(el, control.label, String(value)) as HTMLInputElement;
			if (typeof value === "number") {
				input.type = "number";
				input.step = "any";
				input.required = true;
			} else input.maxLength = 500;
			input.oninput = () => {
				controls[id].value = typeof value === "number" ? input.valueAsNumber : input.value;
			};
		}
	}
	choiceButtons(el, "Width", widths, widths[span - 1], (s) => {
		span = widths.indexOf(s) + 1;
		refresh();
	});
	choiceButtons(
		el,
		"Accent",
		colors,
		color,
		(c) => {
			color = c;
			refresh();
		},
		true
	);
	const anchor = w.kind === "linked" ? field(disclosure(el, "Advanced"), "Block ID (overrides number)", w.anchor ?? "") : undefined;
	const advanced = w.kind === "custom" ? disclosure(el, "Code and height") : undefined;
	const height = advanced ? (field(advanced, "Height in pixels", String(w.height)) as HTMLInputElement) : undefined;
	if (height) {
		height.type = "number";
		height.min = "1";
		height.max = "900";
		height.required = true;
	}
	const html = advanced ? field(advanced, "HTML · only run trusted code", w.html ?? "", true) : undefined;
	let approved = w.html;
	if (advanced && html)
		action(advanced, "Run preview", "play", () => {
			approved = html.value;
			refresh();
		});
	const read = () =>
		cleanWidget({
			...w,
			title: name.value.trim() || w.title,
			span,
			color,
			date: date?.value,
			showArtwork: artwork?.checked,
			daily: daily?.checked,
			note: note?.value,
			block: Number(block?.value),
			anchor: anchor?.value.trim(),
			folder: folder?.value === defaultFolder ? "" : folder?.value,
			target: target?.valueAsNumber,
			property: property?.value.trim(),
			text: book?.value.trim() ?? text?.value,
			height: height?.valueAsNumber,
			html: html?.value,
			controls: w.controls ? controls : undefined,
		});
	const warning = el.createDiv({ cls: "ph-warning", attr: { role: "status" } });
	const { bar, extra } = footer(m);
	action(extra, "Export", "download", () => actions.share(read()), "ph-icon");
	action(extra, "Remix with agent", "bot", () => actions.agent(read()), "ph-icon");
	const save = action(
		bar,
		"Save",
		"check",
		() => {
			refresh();
			if (save.disabled) return;
			actions.save(read());
			m.close();
		},
		"mod-cta"
	);
	m.scope.register(["Mod"], "Enter", (evt) => {
		evt.preventDefault();
		save.click();
		return false;
	});
	let linked: LinkedView | undefined;
	let last = "";
	function refresh() {
		const invalid = el.querySelector<HTMLInputElement>("input:invalid");
		if (invalid) {
			warning.setText(invalid.validationMessage);
			save.disabled = true;
			return;
		}
		let value: Widget;
		try {
			value = read();
		} catch (e) {
			warning.setText(e instanceof Error ? e.message : "Check the fields.");
			save.disabled = true;
			return;
		}
		save.disabled = false;
		if (folder && note) folder.parentElement?.toggle(!value.note);
		warning.setText(
			book && memory.count && value.text !== w.text
				? "Changing books resets the current page."
				: w.kind === "timer" && memory.until && value.target !== w.target
					? "Saving a new duration resets the current session."
					: ""
		);
		if (target)
			for (const b of Array.from(el.querySelectorAll(".ph-presets button")))
				b.setAttribute("aria-pressed", String(b.textContent === target.value + " min"));
		if (property && text) text.disabled = !!value.property;
		label.setText(value.title);
		widthInfo.setText(["1 column", "2 columns", "Full row"][span - 1]);
		card.dataset.color = color;
		left.dataset.span = String(span);
		const signature = JSON.stringify({ ...value, title: "", span: 0, html: approved });
		if (html)
			explanation.setText(
				html.value === approved ? templates.custom[2] : "Use Run preview to see your code changes. Saving runs this code in Home."
			);
		if (last === signature) return;
		last = signature;
		linked?.unload();
		body.empty();
		const draft = { ...value, html: approved, id: w.id };
		if (w.kind === "linked") {
			linked = new LinkedView(p, body, draft);
			linked.load();
		} else
			drawWidget(
				p,
				body,
				draft,
				w.kind === "timer" || (book && value.text !== w.text) ? {} : { ...memory, days: memory.days?.slice() },
				() => {}
			);
	}
	let pending = 0;
	el.oninput = () => {
		el.win.clearTimeout(pending);
		pending = el.win.setTimeout(refresh, w.kind === "custom" ? 200 : 60);
	};
	el.onchange = refresh;
	m.onClose = () => {
		el.win.clearTimeout(pending);
		linked?.unload();
		actions.closed?.();
	};
	refresh();
}
