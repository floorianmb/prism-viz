import { reviewNote } from "./home/noteDialog";
import { snapshotView, type NoteView } from "./home/community";
import { Notice, TFile } from "obsidian";
import PRELUDE from "runtime:prelude";
import type PrismPlugin from "../main";
import { buildDocument, isChartSpec, isTableSpec } from "./document";
import { action, dialog, footer, safe } from "./home/ui";
import { LIBRARIES } from "./libs";
import { buildLive, liveSlot, localSpec, omittedText, publicText, type LivePart } from "./liveDocument";
import { scanTables } from "./noteEdit";
import { parseObject } from "./studio";
import { specSource, tableRef } from "./tableSource";

export function exportLive(p: PrismPlugin, file: TFile | null) {
	void safe(async () => {
		if (!file || file.extension !== "md") throw new Error("Open a Markdown note first.");
		const note = publicText(p.sourceEditor(file)?.getValue() ?? (await p.app.vault.read(file)));
		const tables = scanTables(note);
		const blocks = p.collectVizBlocks(note, file.path);
		const parts: LivePart[] = [];
		const views: NoteView[] = [];
		const others = new Set<string>();
		const theme = p.getTheme();
		const locale = p.uiLocale();
		// Prelude and libraries are stored once in the file; each view refers to them by slot.
		const nonce = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
		const code: Record<string, string> = { prelude: PRELUDE };
		for (const b of blocks) {
			if (!b.lines) continue;
			const token = String(parts.length);
			const part: LivePart = { ...b.lines, title: b.options.title || "View " + (parts.length + 1) };
			parts.push(part);
			const chart = isChartSpec(b.source, b.options);
			if (!(chart || isTableSpec(b.source, b.options)) || b.options.web || b.options.monitor) continue;
			let data;
			try {
				const spec = parseObject(b.source);
				const link = tableRef(specSource(spec))?.note;
				const other = link ? await p.linkedTables(link, file.path) : null;
				data = localSpec(spec, tables, other?.tables);
				if (data && other) others.add(other.path);
			} catch {
				continue;
			}
			if (!data) continue;
			const libs: [string, string][] = [];
			if (chart) {
				code.chart ??= await p.libs.load(LIBRARIES.chart.file);
				libs.push(["chart", liveSlot(nonce, "chart")]);
			}
			views.push(snapshotView(data, chart, b.options.title));
			part.tables = data.tables;
			part.html = buildDocument({
				source: "",
				options: b.options,
				allowlist: [],
				frames: false,
				libs,
				prelude: liveSlot(nonce, "prelude"),
				screenshotLib: "",
				chartSpec: chart ? data.spec : undefined,
				tableSpec: chart ? undefined : data.spec,
				config: {
					token,
					blockId: token,
					sourcePath: "",
					theme,
					state: {},
					shared: {},
					locale,
					autoHeight: true,
					libs: libs.map((v) => v[0]),
					displayMode: "inline",
				},
			}).html;
		}
		const included = parts.filter((b) => b.html).length;
		if (!included) throw new Error("Use a viz chart or table with inline rows or a Markdown table in this note.");
		const build = () => buildLive(file.basename, note, parts, theme.dark, { theme, lang: locale, shared: { nonce, code }, credit: p.settings.liveCredit });
		const { html: first, omitted } = build();
		let html = first;
		const m = dialog(p.app, "Export live document", true, "file-output");
		const el = m.contentEl;
		el.createEl("p", {
			text:
				included +
				" of " +
				parts.length +
				" interactive views included. This file contains note text, all Markdown tables (including collapsed rows) and embedded chart data. Review before sharing.",
		});
		if (others.size) el.createEl("p", { cls: "ph-warning", text: `Whole tables of other notes are in the file too: ${Array.from(others).join(", ")}.` });
		if (included < parts.length)
			el.createEl("p", {
				cls: "ph-warning",
				text: "Skipped " + (parts.length - included) + " views. Custom scripts, external data and vault queries are excluded.",
			});
		const left = omittedText(omitted);
		if (left) el.createEl("p", { cls: "ph-warning", text: left });
		const frame = el.createEl("iframe", { cls: "ph-live", attr: { sandbox: "allow-scripts", title: "Offline preview" } });
		frame.srcdoc = html;
		const credit = el.createEl("label", { cls: "ph-line" });
		const box = credit.createEl("input", { type: "checkbox" });
		box.checked = p.settings.liveCredit;
		credit.createSpan({ text: "Show “Made with Prism for Obsidian” with a link at the end" });
		box.onchange = () => {
			p.settings.liveCredit = box.checked;
			html = build().html;
			frame.srcdoc = html;
			void safe(() => p.saveSettings());
		};
		const { bar: row, extra } = footer(m, false);
		action(
			row,
			"Save HTML beside note",
			"download",
			async () => {
				const path = p.uniquePath(file.parent?.isRoot() ? "" : (file.parent?.path ?? ""), file.basename + " - Live.html");
				await p.app.vault.create(path, html);
				m.close();
				new Notice("Saved " + path);
			},
			"mod-cta"
		);
		action(extra, "Share as template", "package", () => reviewNote(p, { format: "prism-note/1", title: file.basename, views }, true));
	});
}
