import { App, Modal, Notice, setIcon } from "obsidian";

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
