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
	const input = multi ? row.createEl("textarea") : row.createEl("input");
	input.value = value;
	return input;
}
export function select(parent: HTMLElement, title: string, values: string[], value: string, onChange?: (v: string) => void) {
	const el = parent.createEl("label", { cls: "ph-field", text: title }).createEl("select");
	for (const v of values) el.createEl("option", { value: v, text: v || "Auto" });
	el.value = value;
	el.onchange = () => onChange?.(el.value);
	return el;
}
export function dialog(app: App, title: string, wide = false) {
	const m = new Modal(app);
	m.modalEl.addClass("ph-modal");
	if (wide) m.modalEl.addClass("ph-wide");
	m.setTitle(title);
	m.open();
	return m;
}
export async function copyPrompt(value: string) {
	await navigator.clipboard.writeText(value);
	new Notice("Prompt copied. Paste it into your agent.");
}
