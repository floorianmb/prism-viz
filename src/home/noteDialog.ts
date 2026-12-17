import { Notice } from "obsidian";
import type PrismPlugin from "../../main";
import { sanitizeFileName } from "../util";
import { noteMarkdown, readNote, type NotePack } from "./community";
import { action, dialog, footer, sourceDetails } from "./ui";

export function reviewNote(p: PrismPlugin, note: NotePack, exportOnly = false) {
	const data = readNote(JSON.stringify(note));
	const name = sanitizeFileName(data.title).replace(/^\.+/, "") || "Interactive note";
	const m = dialog(p.app, data.title, false, "file-chart-column");
	const el = m.contentEl;
	el.createEl("p", {
		text:
			"Includes " +
			data.views.length +
			" interactive views and their complete data, including filtered rows. Check the contents before sharing.",
	});
	for (const v of data.views) el.createDiv({ cls: "ph-summary", text: v.kind + " · " + String(v.spec.title ?? v.spec.type ?? "Data") });
	const json = JSON.stringify(data, null, 2);
	sourceDetails(el, "Note package", json);
	const { bar: row, extra } = footer(m);
	if (!exportOnly)
		action(
			row,
			"Create note",
			"file-plus",
			async () => {
				const path = p.uniquePath("", name + ".md");
				const file = await p.app.vault.create(path, noteMarkdown(data));
				m.close();
				await p.app.workspace.getLeaf("tab").openFile(file);
			},
			"mod-cta"
		);
	action(
		exportOnly ? row : extra,
		"Save package to vault",
		"download",
		async () => {
			const path = p.uniquePath("", name + ".prism.json");
			await p.app.vault.create(path, JSON.stringify(data));
			m.close();
			new Notice("Saved " + path);
		},
		exportOnly ? "mod-cta" : ""
	);
}
