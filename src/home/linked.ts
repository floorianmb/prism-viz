import { Component, TFile } from "obsidian";
import type PrismPlugin from "../../main";
import { isChartSpec, isTableSpec } from "../document";
import { PrismFrame } from "../frame";
import { emptyOptions } from "../options";
import type { Tile } from "./model";
import { action } from "./ui";

// Keep the link in the board. Resolve it afresh, including after a Studio edit.
// Only declarative specs may render here. Do not copy a source block's other library/online flags.
export class LinkedView extends Component {
	private current?: PrismFrame;
	private source?: string;
	private epoch = 0;
	constructor(
		private p: PrismPlugin,
		private target: HTMLElement,
		private tile: Tile
	) {
		super();
	}
	onload() {
		void this.update();
	}
	onunload() {
		this.epoch++;
	}
	async update() {
		const revision = ++this.epoch;
		const { tile: t, p, target } = this;
		const file = t.note && p.app.vault.getAbstractFileByPath(t.note);
		const clear = () => {
			if (this.current) this.removeChild(this.current);
			this.current = undefined;
			this.source = undefined;
			target.empty();
		};
		if (!(file instanceof TFile) || file.extension !== "md") {
			clear();
			target.createDiv({ cls: "ph-hint", text: "Choose a note in widget settings or pin a view from Studio." });
			return;
		}
		try {
			const text = p.sourceEditor(file)?.getValue() ?? (await p.app.vault.cachedRead(file));
			if (revision !== this.epoch) return;
			const blocks = p.collectVizBlocks(text, file.path);
			const spec = t.anchor ? blocks.find((b) => b.options.id === t.anchor) : blocks[(t.block ?? 1) - 1];
			const chart = spec && isChartSpec(spec.source, spec.options);
			if (!spec || !(chart || isTableSpec(spec.source, spec.options)) || spec.options.web || spec.options.monitor)
				throw new Error("Choose a declarative chart or table.");
			const key = [spec.blockKey, chart, spec.source].join("\n");
			if (this.source === key) return;
			clear();
			this.source = key;
			const options = emptyOptions();
			options.libs = chart ? ["chart"] : [];
			options.table = !chart;
			options.noToolbar = true;
			options.eager = true;
			this.current = this.addChild(new PrismFrame(p, target.createDiv(), { ...spec, options }, { snapshot: false }));
			action(
				target,
				file.basename,
				"arrow-up-right",
				() => p.app.workspace.getLeaf("tab").openFile(file, { eState: { line: (spec.lines?.start ?? 1) - 1 } }),
				"ph-note"
			);
		} catch (e) {
			if (revision !== this.epoch) return;
			clear();
			target.createDiv({ cls: "ph-hint", text: e instanceof Error ? e.message : "Note unavailable." });
		}
	}
}
