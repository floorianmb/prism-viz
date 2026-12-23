// "Convert Charts blocks": rewrites the ```chart and ```advanced-chart blocks of
// the Obsidian Charts plugin (phibr0/obsidian-charts) as ```viz chart blocks.
// Pure text and data functions; src/chartsDialog.ts shows the preview and writes.

import { codeAt } from "./liveDocument";
import type { NoteTable } from "./protocol";
import { plainBody } from "./studioSource";
import { typedRows } from "./typedRows";

type Obj = Record<string, unknown>;

export interface ChartsBlock {
	/** 1-based note lines of the two fences. */
	start: number;
	end: number;
	advanced: boolean;
	/** Body without quote markers and shared indentation. */
	source: string;
	/** Fence characters, and what stands in front of the first and of every further line (quotes, list item). */
	marker: string;
	first: string;
	rest: string;
	/** The block as written, to notice changes before replacing it. */
	original: string;
}

export interface Conversion {
	/** Body of the ```viz chart block; missing when the block cannot be converted. */
	body?: string;
	type?: string;
	/** Why there is no body. */
	problem?: string;
	/** What looks or behaves differently afterwards. */
	notes: string[];
	/** The chart loses its link to a table: the values are copied into the block. */
	copied?: boolean;
}

export interface ConvertContext {
	parse: (yaml: string) => unknown;
	/** Tables of the note the block is in. */
	tables: NoteTable[];
	/** Tables of another note named by `file`, or null when there is no such note. */
	tablesOf?: (file: string) => NoteTable[] | null;
}

const SEGMENTED = new Set(["pie", "doughnut", "polarArea"]);
const CARTESIAN = new Set(["bar", "line"]);
const TYPES = new Set(["bar", "line", "pie", "doughnut", "radar", "polarArea", "bubble", "scatter"]);

export function scanCharts(text: string): ChartsBlock[] {
	const lines = text.split("\n").map((l) => l.replace(/\r$/, ""));
	const out: ChartsBlock[] = [];
	for (let i = 0; i < lines.length; i++) {
		const code = codeAt(lines, i);
		if (!code) continue;
		const kind = /^(advanced-)?chart(?=\s|$)/.exec(code.info);
		if (kind && code.closed) {
			const first = lines[i].slice(0, code.indent);
			const quoted = first.includes(">");
			const body = lines.slice(i + 1, code.last).map((l) => (quoted ? l.replace(/^(?:\s*>)+/, "") : l).replace(/\t/g, "    "));
			out.push({
				start: i + 1,
				end: code.last + 1,
				advanced: !!kind[1],
				source: plainBody(body.join("\n")),
				marker: /^(`+|~+)/.exec(lines[i].slice(code.indent))?.[0] ?? "```",
				first,
				rest: first.replace(/[-*+]|\d+[.)]/g, (m) => " ".repeat(m.length)),
				original: lines.slice(i, code.last + 1).join("\n"),
			});
		}
		i = code.last;
	}
	return out;
}

/** The lines that take the place of a block. */
export function convertedLines(block: ChartsBlock, body: string): string[] {
	return [block.first + block.marker + "viz chart", ...body.split("\n").map((l) => block.rest + l), block.rest + block.marker];
}

/** Replaces blocks in the note text; throws when one of them changed since it was read. */
export function replaceCharts(text: string, changes: { block: ChartsBlock; body: string }[]): string {
	const lines = text.split("\n");
	for (const { block, body } of [...changes].sort((a, b) => b.block.start - a.block.start)) {
		const now = lines.slice(block.start - 1, block.end);
		if (now.map((l) => l.replace(/\r$/, "")).join("\n") !== block.original) throw new Error("The note changed. Run the command again.");
		const cr = now[0].endsWith("\r") ? "\r" : "";
		lines.splice(block.start - 1, now.length, ...convertedLines(block, body).map((l) => l + cr));
	}
	return lines.join("\n");
}

export function convertChart(block: ChartsBlock, ctx: ConvertContext): Conversion {
	const notes: string[] = [];
	try {
		const spec = block.advanced ? advanced(block.source, notes) : simple(block.source, ctx, notes);
		const copied = spec.copied;
		return { body: format(spec.spec), type: String(spec.spec.type), notes, ...(copied ? { copied } : {}) };
	} catch (e) {
		return { problem: e instanceof Error ? e.message : String(e), notes: [] };
	}
}

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const isScalar = (v: unknown) => v === null || typeof v !== "object";
const set = (v: unknown) => v !== undefined && v !== null;
const words = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" || typeof v === "boolean" ? String(v) : "");

/** ```advanced-chart: a Chart.js config as JSON, or { chartOptions, width }. */
function advanced(source: string, notes: string[]): { spec: Obj; copied?: boolean } {
	let raw: unknown;
	try {
		raw = JSON.parse(source);
	} catch {
		throw new Error("This block is not valid JSON.");
	}
	const config = isObj(raw) && isObj(raw.chartOptions) ? raw.chartOptions : raw;
	if (!isObj(config) || !isObj(config.data) || !Array.isArray(config.data.datasets)) throw new Error("This block has no Chart.js data.");
	const type = words(config.type);
	if (!TYPES.has(type)) throw new Error(`Prism has no chart type "${type}" for Chart.js data.`);
	const options = isObj(config.options) ? config.options : {};
	if (isObj(options.plugins) && options.plugins.annotation) notes.push("Annotations are not drawn. Prism has reference lines instead (lines).");
	if (isObj(options.scales) && Object.values(options.scales).some((s) => isObj(s) && /^time/.test(words(s.type)))) {
		throw new Error("This block uses a time axis, which Prism does not have. Chart a table with a date column and group: day instead.");
	}
	return { spec: { type, data: config.data, ...(Object.keys(options).length ? { options } : {}) } };
}

const AXIS = ["Min", "Max", "Reverse", "TickDisplay", "TickPadding", "Display", "Title"];
const KNOWN = new Set([
	...["type", "labels", "series", "id", "file", "layout", "select", "indexAxis", "stacked", "fill", "tension", "spanGaps", "beginAtZero", "legend", "legendPosition"],
	...["labelColors", "transparency", "width", "padding", "textColor", "time", "rMin", "rMax", "bestFit", "bestFitTitle", "bestFitNumber"],
	...AXIS.flatMap((k) => ["x" + k, "y" + k]),
]);

function simple(source: string, ctx: ConvertContext, notes: string[]): { spec: Obj; copied?: boolean } {
	let y: unknown;
	try {
		y = ctx.parse(source);
	} catch {
		throw new Error("This block is not valid YAML, so Charts cannot show it either.");
	}
	if (!isObj(y)) throw new Error("This block is empty.");
	const type = words(y.type);
	if (type !== "sankey" && !TYPES.has(type)) throw new Error(type ? `Prism has no chart type "${type}".` : "This block has no type.");

	const unknown = Object.keys(y).filter((k) => !KNOWN.has(k));
	if (unknown.length) notes.push(`Left out, because Charts ignores it too: ${unknown.join(", ")}.`);
	if (set(y.width) && y.width !== "100%") notes.push("The width is left out: Prism charts are as wide as the note. Set a height to change the size.");
	if (set(y.transparency) || (y.labelColors && !SEGMENTED.has(type))) notes.push("Colors come from your theme, one per series.");
	if (type !== "sankey" && set(y.time)) notes.push("The time axis becomes a normal axis: labels appear as written, evenly spaced.");

	if (type === "sankey") return { spec: sankey(y, notes) };
	const stacked = CARTESIAN.has(type) && y.stacked === true;
	const area = type === "line" && !!y.fill;
	const horizontal = type === "bar" && y.indexAxis === "y";
	const head: Obj = { type: area ? "area" : horizontal ? "hbar" : type };
	const options = chartOptions(y, type, horizontal);
	const tail: Obj = stacked ? { stacked } : {};
	/** Prism hides the legend of a single series; Charts shows it. */
	const finish = (spec: Obj, series: number, titled = true): Obj => {
		if (series === 1 && titled && !SEGMENTED.has(type) && y.legend !== false) put(options, ["plugins", "legend", "display"], true);
		return { ...spec, ...tail, ...(Object.keys(options).length ? { options } : {}) };
	};

	if (set(y.id)) {
		if (y.bestFit) notes.push("Charts draws no line of best fit for tables, so there is none here either.");
		const id = words(y.id).replace(/^\^/, "");
		const file = words(y.file);
		const tables = file ? ctx.tablesOf?.(file) : ctx.tables;
		if (!tables) throw new Error(`The note "${file}" was not found.`);
		const table = tables.find((t) => t.id === id);
		if (!table) throw new Error(`There is no table ^${id} in ${file ? `"${file}"` : "this note"}.`);
		const turned = y.layout === "rows";
		const names = Array.isArray(y.select) ? y.select.map(words) : null;
		const first = table.header[0] || "label";
		// Rows as series: every table row becomes a column.
		const grid = turned ? [[first, ...table.rows.map((r) => r[0])], ...table.header.slice(1).map((h, i) => [h, ...table.rows.map((r) => r[i + 1] ?? "")])] : [[first, ...table.header.slice(1)], ...table.rows];
		const rows = typedRows(grid, {}, true) as Obj[] & { columns: string[] };
		const [x, ...columns] = rows.columns;
		const ys = columns.filter((c) => (names ? names.includes(c) : rows.some((r) => typeof r[c] === "number")));
		if (!ys.length) throw new Error(names ? `The table ^${id} has no ${turned ? "row" : "column"} ${names.join(", ")}.` : `The table ^${id} has no numbers to chart.`);
		if (SEGMENTED.has(type) && ys.length > 1) {
			notes.push("The values are copied from the table: Prism draws one ring per table chart, this one has several.");
			return { spec: finish({ ...head, data: { labels: rows.map((r) => r[x]), datasets: ys.map((c) => ({ label: c, data: rows.map((r) => r[c]) })) } }, ys.length), copied: true };
		}
		if (!turned && !file) return { spec: finish({ ...head, source: "^" + id, ...(table.header[0] ? { x } : {}), y: ys }, ys.length) };
		notes.push(
			file
				? `The values are copied from "${file}". Prism charts read tables of their own note, so later changes there will not show up.`
				: "The values are copied from the table, because its rows are the series. Later changes to the table will not show up."
		);
		return { spec: finish({ ...head, rows: rows.map((r) => Object.fromEntries([x, ...ys].map((c) => [c, r[c]]))), x, y: ys }, ys.length), copied: true };
	}

	if (!Array.isArray(y.labels) || !Array.isArray(y.series) || !y.series.length) throw new Error("This block has no labels or no series, so Charts cannot show it either.");
	const labels = y.labels as unknown[];
	const series = y.series.filter(isObj).map((s) => {
		const { title, data, ...rest } = s;
		return { title: words(title), data: Array.isArray(data) ? (data as unknown[]) : [], rest };
	});
	if (y.bestFit === true && type === "line") {
		const base = series[Number(y.bestFitNumber ?? 0)];
		const fit = base ? bestFit(labels, base.data) : null;
		if (fit) {
			series.push({ title: words(y.bestFitTitle) || "Line of Best Fit", data: fit, rest: {} });
			notes.push("The line of best fit is saved as fixed values. It does not follow when you edit the data.");
		} else notes.push("The line of best fit is left out: it needs numbers as labels and values.");
	}
	const titles = series.map((s) => s.title);
	const plain =
		TYPES.has(type) &&
		type !== "bubble" &&
		type !== "scatter" &&
		(series.length === 1 || (!SEGMENTED.has(type) && titles.every(Boolean) && new Set(titles).size === titles.length)) &&
		labels.every(isScalar) &&
		series.every((s) => !Object.keys(s.rest).length && s.data.length <= labels.length && s.data.every(isScalar));
	if (plain) {
		const ys = series.map((s) => s.title || "value");
		let x = "label";
		while (ys.includes(x)) x += "_";
		const rows = labels.map((l, i) => Object.fromEntries([[x, l], ...series.map((s, n) => [ys[n], s.data[i] ?? null])]) as Obj);
		return { spec: finish({ ...head, rows, x, y: ys }, series.length, !!titles[0]) };
	}
	// Per-series options, points or unnamed series: keep the Chart.js data. It skips the area type, so each series is filled itself.
	const fill = area ? { fill: stacked ? "stack" : "origin" } : {};
	const datasets = series.map((s) => ({ label: s.title, data: s.data, ...fill, ...s.rest }));
	return { spec: finish({ ...head, type: area ? "line" : head.type, data: { labels, datasets } }, 0) };
}

function sankey(y: Obj, notes: string[]): Obj {
	const series = (Array.isArray(y.series) ? y.series : []).filter(isObj);
	const rows = series
		.flatMap((s) => (Array.isArray(s.data) ? (s.data as unknown[]) : []))
		.map((d) => (Array.isArray(d) && d.length === 3 ? { from: d[0] as unknown, to: d[2] as unknown, flow: d[1] as unknown } : isObj(d) ? { from: d.from, to: d.to, flow: d.flow } : null))
		.filter((r) => r !== null);
	if (!rows.length) throw new Error("This block has no flows.");
	if (series.length > 1) notes.push("The flows of all series are drawn in one diagram.");
	const styled = Array.from(new Set(series.flatMap((s) => Object.keys(s).filter((k) => k !== "data" && k !== "title"))));
	if (styled.length) notes.push(`Prism arranges and colors the diagram itself: ${styled.join(", ")} left out.`);
	return { type: "sankey", rows, from: "from", to: "to", y: "flow" };
}

function put(target: Obj, path: string[], value: unknown) {
	let at = target;
	for (const key of path.slice(0, -1)) at = (at[key] ??= {}) as Obj;
	at[path[path.length - 1]] = value;
}

function chartOptions(y: Obj, type: string, horizontal: boolean): Obj {
	const o: Obj = {};
	const copy = (key: string, ...path: string[]) => {
		if (set(y[key])) put(o, path, y[key]);
	};
	if (y.legend === false) put(o, ["plugins", "legend", "display"], false);
	else if (set(y.legendPosition) && y.legendPosition !== "top") copy("legendPosition", "plugins", "legend", "position");
	copy("padding", "layout", "padding");
	copy("textColor", "color");
	if (type === "line" || type === "radar") copy("tension", "elements", "line", "tension");
	if (type === "radar" && y.fill) put(o, ["elements", "line", "fill"], true);
	if (type === "line") {
		copy("spanGaps", "spanGaps");
		if (y.indexAxis === "y") put(o, ["indexAxis"], "y");
	}
	if (CARTESIAN.has(type)) {
		// Bars start at zero anyway. Charts sets this on y, whatever the direction.
		if (set(y.beginAtZero) && !(type === "bar" && (y.beginAtZero === true || horizontal))) copy("beginAtZero", "scales", "y", "beginAtZero");
		for (const axis of ["x", "y"]) {
			copy(axis + "Min", "scales", axis, "min");
			copy(axis + "Max", "scales", axis, "max");
			copy(axis + "Reverse", "scales", axis, "reverse");
			copy(axis + "Display", "scales", axis, "display");
			copy(axis + "TickDisplay", "scales", axis, "ticks", "display");
			copy(axis + "TickPadding", "scales", axis, "ticks", "padding");
			if (y[axis + "Title"]) put(o, ["scales", axis, "title"], { display: true, text: y[axis + "Title"] });
		}
	} else if (type === "radar" || type === "polarArea") {
		copy("beginAtZero", "scales", "r", "beginAtZero");
		copy("rMin", "scales", "r", "min");
		copy("rMax", "scales", "r", "max");
	}
	return o;
}

/** The line Charts draws: it fits the labels to the values and reads the result backwards. */
function bestFit(labels: unknown[], values: unknown[]): number[] | null {
	const n = values.length;
	const xs = values as number[];
	const ys = labels as number[];
	const numbers = (list: unknown[]) => list.every((v) => typeof v === "number" && Number.isFinite(v));
	if (n < 2 || labels.length < n || !numbers(values) || !numbers(labels)) return null;
	const sum = (f: (i: number) => number) => xs.reduce((total, _, i) => total + f(i), 0);
	const [x, y, x2, xy] = [sum((i) => xs[i]), sum((i) => ys[i]), sum((i) => xs[i] * xs[i]), sum((i) => xs[i] * ys[i])];
	const slope = (n * xy - y * x) / (n * x2 - x * x);
	const offset = (y - slope * x) / n;
	const fit = ys.map((v) => Number(((v - offset) / slope).toPrecision(6)));
	return numbers(fit) ? fit : null;
}

/* ------------------------------------------------------------------ YAML */

/** Words that some YAML readers turn into booleans or null. */
const RESERVED = /^(true|false|null|yes|no|on|off)$/i;
const BARE = /^[\p{L}_](?:[\p{L}\p{N}_ -]*[\p{L}\p{N}_])?$/u;

function scalar(v: unknown): string {
	return typeof v === "string" && BARE.test(v) && !/ -/.test(v) && !RESERVED.test(v) ? v : JSON.stringify(v ?? null);
}

/** One line: { label: Monday, Pages: 12 } */
function flow(v: unknown): string {
	if (Array.isArray(v)) return "[" + v.map(flow).join(", ") + "]";
	if (!isObj(v)) return scalar(v);
	const entries = Object.entries(v);
	return entries.length ? "{ " + entries.map(([k, x]) => scalar(k) + ": " + flow(x)).join(", ") + " }" : "{}";
}

function nested(key: string, v: unknown, indent: string): string[] {
	const name = indent + scalar(key) + ":";
	if (Array.isArray(v) && v.length && v.every(isObj)) return [name, ...v.map((x) => indent + "  - " + flow(x))];
	if (isObj(v) && Object.keys(v).length) return [name, ...Object.entries(v).flatMap(([k, x]) => nested(k, x, indent + "  "))];
	return [name + " " + flow(v)];
}

function format(spec: Obj): string {
	const lines: string[] = [];
	for (const [k, v] of Object.entries(spec)) {
		if (k === "source") lines.push("source: " + String(v)); // "^id" as in the docs
		else lines.push(...nested(k, v, ""));
	}
	return lines.join("\n");
}
