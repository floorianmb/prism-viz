import { preset } from "./home/model";
import { Component, MarkdownView, Notice, TFile, parseYaml, stringifyYaml } from "obsidian";
import type PrismPlugin from "../main";
import { isChartSpec, isTableSpec } from "./document";
import { PrismFrame, type BlockSpec } from "./frame";
import { action, copyPrompt, dialog, field, line, safe, select, disclosure, footer } from "./home/ui";
import { scanTables } from "./noteEdit";
import { lookupTable } from "./noteInfo";
import { isTurned, specSource, tableColumns, tableRef } from "./tableSource";
import { trendOptions } from "./runtime/trends";
import { formatSpec, locateBlock, plainBody, replaceBody, sameSpec } from "./studioSource";

export function parseObject(body: string): Record<string, unknown> {
	const value: unknown = parseYaml(body);
	if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expected a YAML or JSON object.");
	return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}
function eligible(s: BlockSpec) {
	return isChartSpec(s.source, s.options) || isTableSpec(s.source, s.options);
}
export function studioCommand(p: PrismPlugin) {
	void safe(async () => {
		const view = p.app.workspace.getActiveViewOfType(MarkdownView);
		const file = view?.file;
		if (!file) throw new Error("Open a note containing a chart or table.");
		const editor = p.sourceEditor(file);
		const pos = editor ? editor.getCursor().line + 1 : 0;
		const blocks = p.collectVizBlocks(editor?.getValue() ?? (await p.app.vault.read(file)), file.path).filter(eligible);
		const current = blocks.find((b) => b.lines && b.lines.start <= pos && b.lines.end >= pos);
		if (current || blocks.length === 1) return openStudio(p, current ?? blocks[0]);
		if (!blocks.length) throw new Error("Studio needs a declarative viz chart or viz table block.");
		const m = dialog(p.app, "Choose a visualization");
		for (const s of blocks)
			action(m.contentEl, (s.options.title || "Block") + " · line " + s.lines?.start, "chart-column", () => {
				m.close();
				openStudio(p, s);
			});
	});
}
export function openStudio(p: PrismPlugin, rendered: BlockSpec) {
	void safe(async () => {
		const file = p.app.vault.getAbstractFileByPath(rendered.sourcePath);
		if (!(file instanceof TFile) || !rendered.lines || !eligible(rendered)) throw new Error("Open the original note to edit in Studio.");
		const source = p.sourceEditor(file)?.getValue() ?? (await p.app.vault.read(file));
		// The rendered block's lines can be stale, and blocks in quotes or callouts are not found here.
		const spec = locateBlock(p.collectVizBlocks(source, file.path).filter(eligible), rendered);
		if (!spec?.lines) throw new Error("Studio could not find this block in the note. It edits viz blocks outside quotes and callouts.");
		const where = spec.lines;
		const fence = source.split("\n")[where.start - 1];
		replaceBody(source, where, fence, spec.source, "test");
		const initial = parseObject(plainBody(spec.source));
		let data = { ...initial };
		const table = isTableSpec(spec.source, spec.options);
		const link = tableRef(specSource(initial));
		// A missing note is the preview's error to report; Studio still opens.
		const tables = link?.note ? await p.linkedTables(link.note, file.path).then((l) => l.tables, () => []) : scanTables(source);
		const m = dialog(p.app, "Prism Studio", true, table ? "table" : "chart-column");
		const layout = m.contentEl.createDiv("ph-studio");
		const preview = layout.createDiv("ph-preview");
		const controls = layout.createDiv("ph-controls");
		const component = new Component();
		component.load();
		const frame = component.addChild(
			new PrismFrame(
				p,
				preview,
				{
					...spec,
					// No note lines: errors of the preview must not mark the block in the editor.
					lines: undefined,
					source: JSON.stringify(data),
					blockKey: spec.blockKey + "~studio",
					options: { ...spec.options, noToolbar: true, eager: true, showSource: false },
				},
				{ snapshot: false }
			)
		);
		const win = preview.win;
		let pending = 0;
		const redraw = () => {
			win.clearTimeout(pending);
			pending = win.setTimeout(() => frame.setSource(JSON.stringify(data)), 200);
		};
		m.onClose = () => {
			win.clearTimeout(pending);
			component.unload();
		};
		const put = (key: string, value: unknown) => {
			if (value === "" || value === undefined) delete data[key];
			else data[key] = value;
			redraw();
		};
		const render = () => {
			controls.empty();
			const title = field(controls, spec.options.title ? "Title inside view" : "Title", String(data.title ?? ""));
			title.placeholder = spec.options.title ? "Optional subtitle" : "Optional";
			title.oninput = () => put("title", title.value);
			const choice = (parent: HTMLElement, key: string, label: string, items: string[]) => {
				const value = String(data[key] ?? "");
				const menu = select(parent, label, [...new Set(["", ...items, value])], value, (v) => {
					put(key, v);
					if (key === "type") {
						render();
						controls.querySelector("select")?.focus();
					}
				});
				const friendly: Record<string, string> = {
					hbar: "Horizontal bars",
					bar: "Bars",
					polarArea: "Polar area",
					kpi: "Key figures",
					zero: "Count as zero",
					break: "Leave a gap",
					skip: "Skip date",
				};
				if (["type", "group", "gaps"].includes(key))
					for (const option of Array.from(menu.options)) {
						const v = option.value;
						if (v)
							option.textContent = Object.prototype.hasOwnProperty.call(friendly, v)
								? friendly[v]
								: v.charAt(0).toUpperCase() + v.slice(1);
					}
			};
			const numeric = (parent: HTMLElement, key: string, label: string, min?: number) => {
				const input = field(parent, label, String(data[key] ?? "")) as HTMLInputElement;
				input.type = "number";
				input.placeholder = "Auto";
				input.step = min === undefined ? "any" : "1";
				if (min !== undefined) input.min = String(min);
				if (key === "height") input.max = "4000";
				input.oninput = () => {
					if (input.validity.valid) put(key, input.value ? Number(input.value) : undefined);
				};
			};
			const toggle = (parent: HTMLElement, key: string, label: string) => {
				const row = parent.createEl("label", { cls: "ph-line" });
				const input = row.createEl("input", { type: "checkbox" });
				input.checked = !!data[key];
				// Unchecking an option the block never had removes it again instead of writing `false`.
				input.onchange = () => put(key, input.checked || (initial[key] === undefined ? undefined : false));
				row.createSpan({ text: label });
			};
			const rows = specSource(data);
			const ref = tableRef(rows);
			const hit = ref && lookupTable(tables, ref.ref);
			const columns =
				ref ? hit && tableColumns(hit, isTurned(data)) : isTurned(data) ? undefined : Array.isArray(rows) ? Object.keys((rows as unknown[])[0] ?? {}) : undefined;
			if (table) {
				select(
					controls,
					"Search box",
					["Auto", "Show", "Hide"],
					data.search === undefined ? "Auto" : data.search ? "Show" : "Hide",
					(v) => put("search", v === "Auto" ? undefined : v === "Show")
				);
				numeric(controls, "pageSize", "Rows per page", 5);
				if (columns)
					choice(
						controls,
						"sort",
						"Sort by",
						columns.flatMap((c) => [c, "-" + c])
					);
			} else {
				choice(controls, "type", "Chart type", [
					"bar",
					"line",
					"area",
					"hbar",
					"pie",
					"doughnut",
					"radar",
					"polarArea",
					"kpi",
					"calendar",
				]);
				if (!data.data && columns?.length) {
					const row = line(controls);
					choice(row, "x", "Labels", columns);
					if (!Array.isArray(data.y)) choice(row, "y", "Values", columns);
					else {
						const values = controls.createDiv("ph-line");
						for (const c of columns) {
							const l = values.createEl("label", { cls: "ph-line" });
							const box = l.createEl("input", { type: "checkbox" });
							box.checked = data.y.includes(c);
							l.createSpan({ text: c });
							box.onchange = () => {
								const current = Array.isArray(data.y) ? (data.y as string[]) : [];
								put("y", box.checked ? [...current, c] : current.filter((n) => n !== c));
							};
						}
					}
				}
				const row = line(controls);
				numeric(row, "height", "Height in pixels", 80);
				const slider = controls.createEl("input", {
					type: "range",
					attr: { min: "80", max: "800", step: "10", "aria-label": "Resize chart" },
				});
				slider.value = String(data.height ?? 300);
				const size = row.querySelector("input");
				slider.oninput = () => {
					if (size) size.value = slider.value;
					put("height", +slider.value);
				};
				size?.addEventListener("input", () => {
					slider.value = size.value || "300";
				});
				const trends = ["bar", "hbar", "line", "area"].includes(String(data.type || "bar"));
				if (trends || data.type === "kpi" || data.goal !== undefined) numeric(row, "goal", "Goal", undefined);
				const edited = ["stacked", "movingAverage", "cumulative", "group", "gaps"].some((key) => data[key] !== undefined);
				if (!data.data && (trends || edited)) {
					const settings = disclosure(controls, "Trends and grouping", edited);
					const row = line(settings);
					numeric(row, "movingAverage", "Rolling average", 2);
					choice(row, "gaps", "Missing dates", ["zero", "break", "skip"]);
					choice(settings, "group", "Group dates", ["day", "week", "month", "quarter", "year"]);
					toggle(settings, "cumulative", "Running total");
					toggle(settings, "stacked", "Stack series");
				}
			}
		};
		render();
		m.contentEl.createEl("p", {
			text: "Saving rewrites the block body in its format (YAML or JSON) and removes comments.",
		});
		const { bar, extra: row } = footer(m, false);
		const changed = () => !sameSpec(initial, data);
		const apply = async () => {
			const invalid = controls.querySelector<HTMLInputElement>("input:invalid");
			if (invalid) {
				const details = invalid.closest("details");
				if (details) details.open = true;
				invalid.reportValidity();
				return false;
			}
			if (!changed()) return true;
			if (!table) {
				const warning = trendOptions(data).warnings[0];
				if (warning) throw new Error(warning);
			}
			const hints = spec.source.split("\n").filter((l) => /^\s*#\s*<!--\s*prism:.*-->\s*$/i.test(l)).map((l) => l.trim());
			const body = [...hints, formatSpec(data, initial, spec.source, stringifyYaml)].join("\n");
			const update = (text: string) => replaceBody(text, where, fence, spec.source, body);
			const editor = p.sourceEditor(file);
			if (editor) {
				// Write the lines replaceBody produced (indentation included), as one undoable change.
				const lines = update(editor.getValue()).split("\n").slice(where.start, where.start + body.split("\n").length);
				editor.replaceRange(lines.join("\n") + "\n", { line: where.start, ch: 0 }, { line: where.end - 1, ch: 0 });
			} else await p.app.vault.process(file, update);
			new Notice("Visualization updated");
			return true;
		};
		action(
			bar,
			"Apply to note",
			"check",
			async () => {
				if (await apply()) m.close();
			},
			"mod-cta"
		);
		const pin = action(row, "Pin saved view", "pin", async () => {
			if (!(await apply())) return;
			const home = await p.openHome();
			home.add({
				...preset("linked"),
				note: file.path,
				anchor: spec.options.id,
				block: (spec.blockIndex ?? 0) + 1,
				title: String(spec.options.title || data.title || file.basename).slice(0, 80),
			});
			m.close();
		});
		const updatePin = () => {
			const label = changed() ? "Apply and pin" : "Pin saved view";
			pin.lastElementChild?.setText(label);
			pin.setAttribute("aria-label", label);
			pin.title = label;
		};
		controls.addEventListener("input", updatePin);
		controls.addEventListener("change", updatePin);
		action(row, "Reset", "rotate-ccw", () => {
			data = { ...initial };
			updatePin();
			render();
			redraw();
		});
		action(
			row,
			"Copy for agent",
			"bot",
			() =>
				copyPrompt(
					"Improve this Prism viz " +
						(table ? "table" : "chart") +
						" specification. Preserve its data source and column names. Return valid YAML.\n" +
						stringifyYaml(data)
				),
			"ph-icon"
		);
	});
}
