import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { convertChart, convertedLines, replaceCharts, scanCharts, type Conversion } from "../src/chartsImport";
import { lintNote } from "../src/lint";
import { scanTables } from "../src/noteEdit";
import { chartConfig, specWarnings, type ChartSpec } from "../src/runtime/chartSpec";

const note = (...body: string[]) => ["```chart", ...body, "```"].join("\n");

/** Converts the first block of a note; the result must also pass Prism's own linter in place. */
function convert(text: string, tablesOf?: (file: string) => ReturnType<typeof scanTables> | null): Conversion & { spec: ChartSpec } {
	const [block] = scanCharts(text);
	const out = convertChart(block, { parse, tables: scanTables(text), tablesOf });
	if (!out.body) return { ...out, spec: {} };
	const lint = lintNote(replaceCharts(text, [{ block, body: out.body }]));
	assert.deepEqual(lint.blocks.flatMap((b) => b.errors), [], out.body);
	assert.equal(lint.blocks.length, 1);
	const spec = parse(out.body) as ChartSpec;
	assert.deepEqual(specWarnings(spec, Array.isArray(spec.rows) ? spec.rows : null), []);
	return { ...out, spec };
}
type Config = { type: string; data: { labels: unknown[]; datasets: Record<string, unknown>[] }; options: Record<string, any> };
const config = (spec: ChartSpec) => chartConfig(spec, (spec.rows as Record<string, unknown>[]) ?? null) as unknown as Config;

const DAYS = "labels: [Monday, Tuesday, Wednesday]";
const TWO = ["series:", "  - title: Title 1", "    data: [1, 2, 3]", "  - title: Title 2", "    data: [5, 4, 3]"];

test("a plain Charts block becomes readable rows with the same labels, series and values", () => {
	const out = convert(note("type: bar", DAYS, ...TWO, "width: 80%", "beginAtZero: true"));
	assert.equal(
		out.body,
		[
			"type: bar",
			"rows:",
			"  - { label: Monday, Title 1: 1, Title 2: 5 }",
			"  - { label: Tuesday, Title 1: 2, Title 2: 4 }",
			"  - { label: Wednesday, Title 1: 3, Title 2: 3 }",
			"x: label",
			"y: [Title 1, Title 2]",
		].join("\n")
	);
	assert.equal(out.notes.length, 1);
	assert.match(out.notes[0], /width/);
	const { data } = config(out.spec);
	assert.deepEqual(data.labels, ["Monday", "Tuesday", "Wednesday"]);
	assert.deepEqual(data.datasets.map((d) => [d.label, d.data]), [["Title 1", [1, 2, 3]], ["Title 2", [5, 4, 3]]]);
});

test("every modifier of Charts lands on its Chart.js option", () => {
	const line = config(
		convert(note("type: line", DAYS, ...TWO, "tension: 0.5", "spanGaps: true", "beginAtZero: true", "legend: false", "yMin: -1", "yMax: 9", "yTitle: Pages read", "xReverse: true", "xDisplay: false", "yTickDisplay: false", "yTickPadding: 4", "padding: 8", "textColor: red")).spec
	);
	assert.equal(line.type, "line");
	assert.equal(line.options.elements.line.tension, 0.5);
	assert.equal(line.options.spanGaps, true);
	assert.equal(line.options.plugins.legend.display, false);
	assert.deepEqual(line.options.scales.y, { beginAtZero: true, min: -1, max: 9, ticks: { display: false, padding: 4 }, title: { display: true, text: "Pages read" } });
	assert.deepEqual(line.options.scales.x, { reverse: true, display: false });
	assert.equal(line.options.layout.padding, 8);
	assert.equal(line.options.color, "red");

	const bar = convert(note("type: bar", DAYS, ...TWO, "indexAxis: y", "stacked: true", "legendPosition: left"));
	assert.equal(bar.type, "hbar");
	const { options } = config(bar.spec);
	assert.equal(options.indexAxis, "y");
	assert.deepEqual(options.scales, { x: { stacked: true }, y: { stacked: true } });
	assert.equal(options.plugins.legend.position, "left");

	const radar = config(convert(note("type: radar", DAYS, ...TWO, "rMin: 0", "rMax: 10", "fill: true", "beginAtZero: true")).spec);
	assert.deepEqual(radar.options.scales.r, { beginAtZero: true, min: 0, max: 10 });
	assert.equal(radar.options.elements.line.fill, true);
});

test("filled lines become areas, stacked or not", () => {
	assert.deepEqual(config(convert(note("type: line", DAYS, ...TWO, "fill: true")).spec).data.datasets.map((d) => d.fill), ["origin", "origin"]);
	const stacked = convert(note("type: line", DAYS, ...TWO, "fill: true", "stacked: true"));
	assert.equal(stacked.type, "area");
	assert.deepEqual(config(stacked.spec).data.datasets.map((d) => d.fill), ["stack", "stack"]);
	// With options of its own a series keeps the Chart.js data, which has no area type: the fill is written out.
	const own = convert(note("type: line", DAYS, "series:", "  - title: A", "    data: [1, 2, 3]", "    borderColor: red", "  - title: B", "    data: [3, 2, 1]", "    fill: false", "fill: true"));
	assert.equal(own.type, "line");
	assert.deepEqual(config(own.spec).data.datasets, [
		{ label: "A", data: [1, 2, 3], fill: "origin", borderColor: "red" },
		{ label: "B", data: [3, 2, 1], fill: false },
	]);
});

test("one series keeps its legend, a pie keeps its slices, several rings keep Chart.js data", () => {
	const one = config(convert(note("type: bar", DAYS, "series:", "  - title: Pages", "    data: [1, 2]")).spec);
	assert.equal(one.options.plugins.legend.display, true);
	assert.deepEqual(one.data.datasets[0].data, [1, 2, null]);
	const untitled = convert(note("type: bar", DAYS, "series:", "  - data: [1, 2, 3]"));
	assert.deepEqual(untitled.spec.y, ["value"]);
	assert.equal(config(untitled.spec).options.plugins.legend.display, false);
	const pie = convert(note("type: pie", DAYS, "series:", "  - title: Share", "    data: [1, 2, 3]", "labelColors: true"));
	assert.deepEqual(pie.notes, []);
	assert.deepEqual(config(pie.spec).data.datasets[0].data, [1, 2, 3]);
	const rings = config(convert(note("type: doughnut", DAYS, ...TWO)).spec);
	assert.equal(rings.data.datasets.length, 2);
});

test("points, repeated titles and odd names survive", () => {
	const bubble = config(convert(note("type: bubble", "labels: [a]", "series:", "  - title: P", "    data:", "      - { x: 1, y: 2, r: 9 }", "      - { x: 3, y: 4, r: 5 }")).spec);
	assert.deepEqual(bubble.data.datasets[0].data, [{ x: 1, y: 2, r: 9 }, { x: 3, y: 4, r: 5 }]);
	const twice = config(convert(note("type: line", DAYS, "series:", "  - title: A", "    data: [1, 2, 3]", "  - title: A", "    data: [3, 2, 1]")).spec);
	assert.deepEqual(twice.data.datasets.map((d) => d.data), [[1, 2, 3], [3, 2, 1]]);
	const names = ["label", "yes", "a: b", "- x", "2023", 'say "hi"', "Größe", "{x}", "null", "#tag", "a, b", "x - y"];
	const odd = convert(note("type: line", "labels: ['no', '2026-01-01', 'a # b', 7]", "series:", ...names.map((n) => `  - title: ${JSON.stringify(n)}\n    data: [1, null, 3, 4]`)));
	const { data } = config(odd.spec);
	assert.deepEqual(data.labels, ["no", "2026-01-01", "a # b", 7]);
	assert.deepEqual(data.datasets.map((d) => d.label), names);
	for (const d of data.datasets) assert.deepEqual(d.data, [1, null, 3, 4]);
});

test("sankey flows become from, to and flow rows", () => {
	const out = convert(note("type: sankey", "labels: [Oil]", "series:", "  - data:", "      - [Oil, 15, Fossil Fuels]", "      - { from: Fossil Fuels, flow: 9, to: Energy }", "    colorFrom:", "      Oil: black"));
	assert.deepEqual(out.spec.rows, [
		{ from: "Oil", to: "Fossil Fuels", flow: 15 },
		{ from: "Fossil Fuels", to: "Energy", flow: 9 },
	]);
	assert.match(out.notes.join(), /colorFrom/);
});

const TABLE = ["|       | Test1 | Test2 | Note |", "| ----- | ----- | ----- | ---- |", "| Data1 | 1     | 2     | good |", "| Data2 | 3     | 2,5   | bad  |", "^table", ""].join("\n");

test("a linked table stays linked when its columns are the series", () => {
	const out = convert(TABLE + note("type: bar", "id: table", "beginAtZero: true"));
	assert.equal(out.body, ["type: bar", "source: ^table", "y: [Test1, Test2]"].join("\n"));
	const one = convert(TABLE.replace("|       |", "| Name |") + note("type: line", "id: table", "select: [Test2]", "layout: columns"));
	assert.equal(one.spec.x, "Name");
	assert.deepEqual(one.spec.y, ["Test2"]);
	assert.deepEqual(one.spec.options, { plugins: { legend: { display: true } } });
});

test("rows as series, tables of another note and several rings stay linked", () => {
	const turned = convert(TABLE + note("type: bar", "id: table", "layout: rows", "select: [Data2]"));
	assert.equal(turned.body, ["type: bar", "source: ^table", "layout: rows", "y: [Data2]", "options:", "  plugins:", "    legend:", "      display: true"].join("\n"));
	const other = convert(note("type: bar", "id: table", "file: My Data"), (file) => (file === "My Data" ? scanTables(TABLE) : null));
	assert.equal(other.body, ["type: bar", 'source: "[[My Data#^table]]"', "y: [Test1, Test2]"].join("\n"));
	assert.deepEqual(other.notes, []);
	const rings = convert(TABLE + note("type: doughnut", "id: table"));
	assert.equal(rings.body, ["type: doughnut", "source: ^table", "y: [Test1, Test2]"].join("\n"));
	assert.match(convert(note("type: bar", "id: table", "file: Gone"), () => null).problem ?? "", /"Gone" was not found/);
	assert.match(convert(note("type: bar", "id: nope")).problem ?? "", /no table \^nope in this note/);
	assert.match(convert(TABLE + note("type: bar", "id: table", "select: [Nope]")).problem ?? "", /no column Nope/);
	assert.match(convert(TABLE + note("type: bar", "id: table", "layout: rows", "select: [Nope]")).problem ?? "", /no row Nope/);
});

test("the line of best fit is the one Charts draws, or is left out with a note", () => {
	const out = convert(note("type: line", "labels: [1, 2, 3, 4]", "series:", "  - title: A", "    data: [2, 4, 6, 8]", "bestFit: true", "bestFitTitle: Trend"));
	assert.deepEqual(config(out.spec).data.datasets.map((d) => [d.label, d.data]), [["A", [2, 4, 6, 8]], ["Trend", [2, 4, 6, 8]]]);
	assert.match(out.notes.join(), /fixed values/);
	const days = convert(note("type: line", DAYS, ...TWO, "bestFit: true"));
	assert.equal(days.spec.y?.length, 2);
	assert.match(days.notes.join(), /left out/);
});

test("advanced-chart keeps its Chart.js config, with or without a wrapper", () => {
	const chart = { type: "bar", data: { labels: ["a"], datasets: [{ label: "A", data: [1], backgroundColor: "red" }] }, options: { scales: { y: { max: 5 } } } };
	for (const json of [chart, { chartOptions: chart, width: "50%" }]) {
		const out = convert("```advanced-chart\n" + JSON.stringify(json, null, 2) + "\n```");
		const c = config(out.spec);
		assert.deepEqual(c.data, chart.data);
		assert.equal(c.options.scales.y.max, 5);
	}
	assert.match(convert("```advanced-chart\n{oops\n```").problem ?? "", /not valid JSON/);
	assert.match(convert("```advanced-chart\n" + JSON.stringify({ ...chart, options: { scales: { x: { type: "time" } } } }) + "\n```").problem ?? "", /time axis/);
});

test("blocks that Charts cannot show are explained, not converted", () => {
	assert.match(convert(note("type: bar", "series: [")).problem ?? "", /not valid YAML/);
	assert.match(convert(note("")).problem ?? "", /empty/);
	assert.match(convert(note("type: bar", DAYS)).problem ?? "", /no labels or no series/);
	assert.match(convert(note("type: candlestick", DAYS, ...TWO)).problem ?? "", /candlestick/);
});

test("blocks are found in lists, quotes and tabs, but not inside other code", () => {
	const text = [
		"````md",
		"```chart",
		"type: bar",
		"```",
		"````",
		"```charts",
		"```",
		"> [!note] Callout",
		"> ```chart",
		"> type: bar",
		"> labels: [a]",
		"> series:",
		"> \t- title: A",
		"> \t  data: [1]",
		"> ```",
		"- ~~~chart",
		"  type: pie",
		"  labels: [a]",
		"  series:",
		"    - data: [1]",
		"  ~~~",
		"end",
	].join("\n");
	const blocks = scanCharts(text);
	assert.deepEqual(blocks.map((b) => [b.start, b.end]), [[9, 15], [16, 21]]);
	const changes = blocks.map((block) => ({ block, body: convertChart(block, { parse, tables: [] }).body ?? "" }));
	const out = replaceCharts(text, changes).split("\n");
	assert.deepEqual(out.slice(0, 8), text.split("\n").slice(0, 8));
	assert.deepEqual(out.slice(8), [
		"> ```viz chart",
		"> type: bar",
		"> rows:",
		">   - { label: a, A: 1 }",
		"> x: label",
		"> y: [A]",
		"> options:",
		">   plugins:",
		">     legend:",
		">       display: true",
		"> ```",
		"- ~~~viz chart",
		"  type: pie",
		"  rows:",
		"    - { label: a, value: 1 }",
		"  x: label",
		"  y: [value]",
		"  ~~~",
		"end",
	]);
});

test("replacing keeps Windows line endings and refuses a note that changed", () => {
	const text = ("before\n" + note("type: bar", DAYS, ...TWO) + "\nafter").replace(/\n/g, "\r\n");
	const [block] = scanCharts(text);
	const out = replaceCharts(text, [{ block, body: "type: bar" }]);
	assert.equal(out, "before\r\n```viz chart\r\ntype: bar\r\n```\r\nafter");
	assert.deepEqual(convertedLines(block, "a\nb"), ["```viz chart", "a", "b", "```"]);
	assert.throws(() => replaceCharts("new line\r\n" + text, [{ block, body: "type: bar" }]), /note changed/);
});
