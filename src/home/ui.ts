import { App, FuzzySuggestModal, Modal, Notice, setIcon } from "obsidian";

export function action(parent: HTMLElement, label: string, icon: string, run: () => unknown, cls = "") {
	const b = parent.createEl("button", { cls: "ph-button " + cls, attr: { type: "button", "aria-label": label, title: label } });
	if (icon) setIcon(b.createSpan(), icon);
	if (!cls.includes("ph-icon")) b.createSpan({ text: label });
	b.onclick = () => {
		void safe(run);
	};
	return b;
}
export async function safe(run: () => unknown) {
	try {
		await run();
	} catch (e) {
		new Notice(e instanceof Error ? e.message : String(e));
	}
}
export function line(parent: HTMLElement) {
	return parent.createDiv("ph-line");
}
export function field(parent: HTMLElement, label: string, value: string, multi = false) {
	const row = parent.createEl("label", { cls: "ph-field", text: label });
	const input = multi ? row.createEl("textarea") : row.createEl("input", { type: "text" });
	input.value = value;
	return input;
}
/** A text field turned into another kind of input: `props` sets type, min, max, step, required and the like. */
export function inputField(
	parent: HTMLElement,
	label: string,
	value: string,
	props: Partial<Pick<HTMLInputElement, "type" | "min" | "max" | "step" | "required" | "placeholder" | "maxLength">>
) {
	return Object.assign(field(parent, label, value) as HTMLInputElement, props);
}
export function checkbox(parent: HTMLElement, label: string, checked: boolean) {
	const row = parent.createEl("label", { cls: "ph-line" });
	const input = row.createEl("input", { type: "checkbox" });
	input.checked = checked;
	row.createSpan({ text: label });
	return input;
}
export function select(parent: HTMLElement, title: string, values: string[], value: string, onChange?: (v: string) => void) {
	const row = parent.createEl("label", { cls: "ph-field ph-select", text: title });
	const el = row.createEl("select");
	setIcon(row.createSpan("ph-chevron"), "chevron-down");
	for (const v of values) el.createEl("option", { value: v, text: v || "Auto" });
	el.value = value;
	el.onchange = () => onChange?.(el.value);
	return el;
}
export function dialog(app: App, title: string, wide = false, icon = "sliders-horizontal") {
	const m = new Modal(app);
	m.modalEl.addClass("ph-modal");
	if (wide) m.modalEl.addClass("ph-wide");
	m.setTitle(title);
	setIcon(m.titleEl.createSpan("ph-dialog-icon"), icon);
	m.titleEl.prepend(m.titleEl.lastChild!);
	m.open();
	return m;
}
export async function copyPrompt(value: string) {
	await navigator.clipboard.writeText(value);
	new Notice("Prompt copied. Paste it into your agent.");
}

// All editors keep actions outside the scrolling content, with one primary action on the right.
export function footer(m: Modal, cancel = true) {
	const bar = m.modalEl.createDiv("ph-footer");
	const extra = bar.createDiv("ph-extra");
	if (cancel) action(bar, "Cancel", "", () => m.close(), "ph-quiet");
	return { bar, extra };
}
export function disclosure(el: HTMLElement, title: string, open = false) {
	const details = el.createEl("details", { cls: "ph-details" });
	details.open = open;
	details.createEl("summary", { text: title });
	return details.createDiv("ph-stack");
}
export function sourceDetails(el: HTMLElement, title: string, value: string, show = false) {
	const holder = disclosure(el, title, show);
	const input = holder.createEl("textarea", { cls: "ph-code", attr: { "aria-label": title } });
	input.readOnly = true;
	input.value = value;
}
export function group(el: HTMLElement, label: string) {
	const g = el.createDiv({ cls: "ph-stack", attr: { role: "group", "aria-label": label } });
	g.createDiv({ cls: "ph-caption", text: label });
	return g;
}
export function choiceButtons(
	el: HTMLElement,
	title: string,
	choices: string[],
	value: string,
	change: (value: string) => void,
	swatches = false
) {
	const holder = group(el, title);
	holder.addClass("ph-choice");
	const row = holder.createDiv(swatches ? "ph-colors" : "ph-options");
	const paint = () => {
		for (const b of Array.from(row.querySelectorAll("button"))) {
			const selected = b.dataset.value === value;
			b.setAttribute("aria-pressed", String(selected));
			if (swatches) {
				const mark = b.createSpan();
				b.replaceChildren(mark);
				if (selected) setIcon(mark, "check");
			}
		}
	};
	for (const option of choices) {
		const b = action(
			row,
			option,
			"",
			() => {
				value = option;
				paint();
				change(value);
			},
			swatches ? "ph-icon ph-swatch" : "ph-option"
		);
		b.dataset.value = option;
		if (swatches) b.dataset.color = option;
	}
	paint();
	return row;
}

// Vaults can hold thousands of notes or images. A searchable list scales where a native select does not.
class Choices extends FuzzySuggestModal<string> {
	constructor(
		app: App,
		private items: string[],
		private pick: (value: string) => void,
		placeholder: string
	) {
		super(app);
		this.setPlaceholder(placeholder);
	}
	getItems() {
		return this.items;
	}
	getItemText(value: string) {
		return value;
	}
	onChooseItem(value: string) {
		this.pick(value);
	}
}
export function chooseFrom(app: App, items: string[], placeholder: string, pick: (value: string) => void) {
	new Choices(app, items, pick, placeholder).open();
}
/** A field that shows its value and opens a search to change it. An empty value means `empty`. */
export function picker(
	app: App,
	parent: HTMLElement,
	title: string,
	value: string,
	empty: string,
	items: () => string[],
	change?: (value: string) => void,
	clearLabel = "Use " + empty
) {
	const row = parent.createDiv({ cls: "ph-field", text: title });
	const bar = line(row);
	bar.addClass("ph-picker");
	const state = { value };
	const open = action(bar, title, "search", () => chooseFrom(app, items(), title, set), "ph-pick");
	const label = open.querySelector("span:last-child") as HTMLElement;
	const clear = action(bar, clearLabel, "x", () => set(""), "ph-icon");
	function paint() {
		const shown = state.value || empty;
		label.setText(shown);
		open.title = shown;
		open.setAttribute("aria-label", title + ": " + shown + ". Change");
		clear.toggle(!!state.value);
	}
	function set(next: string) {
		state.value = next;
		paint();
		change?.(next);
	}
	paint();
	return state;
}
/** Resolves true only when the reader presses `label`. `message` is a paragraph, or fills the dialog itself. */
export function confirmDialog(
	app: App,
	title: string,
	message: string | ((el: HTMLElement) => void),
	label: string,
	icon = "triangle-alert"
): Promise<boolean> {
	return new Promise((resolve) => {
		const m = dialog(app, title, false, icon);
		let answered = false;
		if (typeof message === "string") m.contentEl.createEl("p", { text: message });
		else message(m.contentEl);
		action(
			footer(m).bar,
			label,
			"",
			() => {
				answered = true;
				m.close();
			},
			"mod-warning"
		);
		m.onClose = () => resolve(answered);
	});
}
