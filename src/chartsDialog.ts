// The "Convert Charts blocks" command: preview of every converted block, then
// either replaces them in the note or writes the result to a copy of it.

import { Component, Notice, TFile, parseYaml } from "obsidian";
import type PrismPlugin from "../main";
import { convertChart, replaceCharts, scanCharts, type ChartsBlock, type Conversion } from "./chartsImport";
import { PrismFrame } from "./frame";
import { action, chooseFrom, dialog, footer, safe, sourceDetails } from "./home/ui";
import { scanTables } from "./noteEdit";

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Converts the open note, or lets the reader pick one when it has no Charts blocks. */
export function convertCommand(p: PrismPlugin) {
	void safe(async () => {
		const active = p.app.workspace.getActiveFile();
		if (active?.extension === "md" && scanCharts(await current(p, active)).length) return openConvert(p, active);
		const found = new Map<string, TFile>();
		for (const file of p.app.vault.getMarkdownFiles()) {
			const text = await p.app.vault.cachedRead(file);
			const n = /(`{3}|~{3})\s*(advanced-)?chart\b/.test(text) ? scanCharts(text).length : 0;
			if (n) found.set(`${file.path} · ${count(n, "chart")}`, file);
		}
		if (!found.size) throw new Error("Prism: no note in this vault has blocks of the Charts plugin.");
		chooseFrom(p.app, Array.from(found.keys()).sort(), `${count(found.size, "note")} with Charts blocks`, (name) => {
			const file = found.get(name);
			if (file)
				void safe(async () => {
					await p.app.workspace.getLeaf(false).openFile(file);
					await openConvert(p, file);
				});
		});
	});
}

/** Text of the note, with unsaved changes when it is open in an editor. */
async function current(p: PrismPlugin, file: TFile) {
	return p.sourceEditor(file)?.getValue() ?? (await p.app.vault.read(file));
}

async function openConvert(p: PrismPlugin, file: TFile) {
	const text = await current(p, file);
	const blocks = scanCharts(text);
	const tables = scanTables(text);
	// Tables of other notes, read before the (synchronous) conversion asks for them.
	const others = new Map<string, ReturnType<typeof scanTables>>();
	for (const block of blocks) {
		const name = /^\s*file:\s*(.+?)\s*$/m.exec(block.source)?.[1].replace(/^(["'])(.*)\1$/, "$2");
		const target = name ? p.app.metadataCache.getFirstLinkpathDest(name, file.path) : null;
		if (name && target) others.set(name, scanTables(await current(p, target)));
	}
	const items = blocks.map((block) => {
		const result = convertChart(block, { parse: parseYaml, tables, tablesOf: (name) => others.get(name) ?? null });
		// A chart that would lose its link to a table is only converted when the reader asks for it.
		return { block, result, on: !!result.body && !result.copied };
	});

	const m = dialog(p.app, "Convert Charts blocks", true, "chart-column");
	const component = new Component();
	component.load();
	m.onClose = () => component.unload();
	m.contentEl.createEl("p", { text: `${count(blocks.length, "chart")} of the Charts plugin in ${file.basename}. This is how they look in Prism. Nothing changes until you choose a button below.` });

	const { bar, extra } = footer(m);
	const chosen = () => items.flatMap(({ block, result, on }) => (on && result.body ? [{ block, body: result.body }] : []));
	const copy = action(extra, "Save as a copy", "copy", async () => {
		const path = p.uniquePath(file.parent?.isRoot() ? "" : (file.parent?.path ?? ""), file.basename + " - Prism.md");
		const made = await p.app.vault.create(path, replaceCharts(text, chosen()));
		m.close();
		await p.app.workspace.getLeaf("tab").openFile(made);
		new Notice(`Prism: saved ${path}. The original note is unchanged.`);
	});
	const replace = action(
		bar,
		"Replace in note",
		"",
		async () => {
			const changes = chosen();
			const undo = await write(p, file, changes);
			m.close();
			new Notice(`Prism: converted ${count(changes.length, "chart")}.${undo ? " Undo brings the originals back." : ""}`);
		},
		"mod-cta"
	);
	const update = () => {
		const none = !chosen().length;
		copy.disabled = none;
		replace.disabled = none;
	};
	items.forEach((item, i) => preview(p, component, m.contentEl, file, item, i, update));
	update();
}

function preview(p: PrismPlugin, component: Component, parent: HTMLElement, file: TFile, item: { block: ChartsBlock; result: Conversion; on: boolean }, index: number, update: () => void) {
	const { block, result } = item;
	const card = parent.createDiv("ph-convert");
	const row = card.createEl("label", { cls: "ph-line" });
	const box = row.createEl("input", { type: "checkbox" });
	box.checked = item.on;
	box.disabled = !result.body;
	box.onchange = () => {
		item.on = box.checked;
		update();
	};
	row.createEl("strong", { text: `Chart ${index + 1}` });
	row.createSpan({ cls: "ph-convert-note", text: `line ${block.start}${result.type ? " · " + result.type : ""}` });
	if (!result.body) {
		card.createEl("p", { cls: "ph-warning", text: `Stays as it is. ${result.problem}` });
		return;
	}
	for (const text of result.notes) card.createEl("p", { cls: result.copied ? "ph-warning" : "ph-convert-note", text });
	const lines = ["```viz chart", ...result.body.split("\n"), "```"];
	const spec = p.specFromSection(result.body, file.path, { text: lines.join("\n"), lineStart: 0, lineEnd: lines.length - 1 });
	component.addChild(
		new PrismFrame(
			p,
			card.createDiv("ph-preview"),
			// No note lines: the block is not in the note yet, so its errors must not mark a line there.
			{ ...spec, lines: undefined, blockKey: `${file.path}#charts-${index}`, options: { ...spec.options, noToolbar: true } },
			{ snapshot: false }
		)
	);
	sourceDetails(card, "Code", result.body);
}

/** Writes the blocks into the note; true when the editor can undo it. */
async function write(p: PrismPlugin, file: TFile, changes: { block: ChartsBlock; body: string }[]): Promise<boolean> {
	const editor = p.sourceEditor(file);
	if (!editor) {
		await p.app.vault.process(file, (text) => replaceCharts(text, changes));
		return false;
	}
	const before = editor.getValue();
	const after = replaceCharts(before, changes).split("\n");
	// One change per block keeps the cursor and scroll position; one transaction is one undo step.
	let shift = 0;
	const edits = [...changes]
		.sort((a, b) => a.block.start - b.block.start)
		.map(({ block, body }) => {
			const size = body.split("\n").length + 2;
			const from = block.start - 1 + shift;
			shift += size - (block.end - block.start + 1);
			return { from: { line: block.start - 1, ch: 0 }, to: { line: block.end - 1, ch: editor.getLine(block.end - 1).length }, text: after.slice(from, from + size).join("\n") };
		});
	editor.transaction({ changes: edits });
	return true;
}
