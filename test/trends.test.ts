import { test } from "node:test";
import assert from "node:assert/strict";
import { ChartSpec, chartConfig, chartDescription, chartTable, dataWarnings, referenceLabelSide, specWarnings } from "../src/runtime/chartSpec";
import { isoDay, periodOf, periodRange } from "../src/runtime/periods";
import { readNote } from "../src/home/community";
import { lintNote } from "../src/lint";
import { kpiValues } from "../src/runtime/kpi";

const journal = [
	{ day: "2026-03-05", pages: 3, book: "A" },
	{ day: "2026-01-02", pages: 8, book: "A" },
	{ day: "2026-03-02", pages: 4, book: "B" },
	{ day: "2026-03-03", pages: 1, book: "A" },
];
const monthly = { group: "month", x: "day", y: "pages" };
const split = { ...monthly, series: "book" };
const table = (spec: ChartSpec) => chartTable(chartConfig(spec, journal), "Month");

test("group and series: limit keeps every value for the last period, including duplicate observations", () => {
	assert.deepEqual(table({ ...split, limit: 1 }), { columns: ["Month", "A", "B"], rows: [["2026-03", 4, 4]] });
	assert.deepEqual(table({ ...split, sort: "-day", limit: 1 }).rows, [["2026-03", 4, 4]]);
});

test("period gaps can mean zero, unknown, or no label", () => {
	assert.deepEqual(table({ ...split, gaps: "zero" }).rows, [["2026-01", 8, 0], ["2026-02", 0, 0], ["2026-03", 4, 4]]);
	assert.deepEqual(table({ ...split, gaps: "break" }).rows, [["2026-01", 8, null], ["2026-02", null, null], ["2026-03", 4, 4]]);
	assert.deepEqual(table({ ...monthly, gaps: "skip" }).rows, [["2026-01", 8], ["2026-03", 8]]);
	assert.deepEqual(table({ ...monthly, gaps: "zero", aggregate: "avg" }).rows[1], ["2026-02", 0]);
	assert.deepEqual(table({ ...monthly, gaps: "break" }).rows[1], ["2026-02", null]);
});

test("averages use entire windows before limit and follow each series into CSV", () => {
	const result = table({ ...split, gaps: "zero", limit: 1, movingAverage: 3 });
	assert.deepEqual(result, { columns: ["Month", "A", "B", "A · MA 3", "B · MA 3"], rows: [["2026-03", 4, 4, 4, 4 / 3]] });
});

test("a break resets the average, preserves the running total and never becomes a zero", () => {
	const rows = [0, 4, 8, null, 2, -2, "6", "bad", 10].map((n, i) => ({ i, n }));
	const result = chartTable(chartConfig({ x: "i", y: "n", movingAverage: 2, cumulative: true }, rows));
	assert.deepEqual(result.rows.map((r) => r[1]), [0, 4, 12, null, 14, 12, 18, null, 28]);
	assert.deepEqual(result.rows.map((r) => r[2]), [null, 2, 8, null, null, 13, 15, null, null]);
});

test("cumulative totals respect filters and negative values, independent of the displayed range", () => {
	assert.deepEqual(table({ ...monthly, filter: { book: "A" }, cumulative: true, limit: 1 }).rows, [["2026-03", 12]]);
	assert.deepEqual(table({ ...split, cumulative: true, gaps: "zero" }).rows, [["2026-01", 8, 0], ["2026-02", 8, 0], ["2026-03", 12, 4]]);
	assert.deepEqual(table({ ...monthly, movingAverage: 2, filter: { book: "C" } }).rows, []);
});

test("trend overlays have a separate legend, original source, no area or data labels", () => {
	const cfg = chartConfig({ ...split, type: "area", movingAverage: 2, cumulative: true }, journal, "de-DE") as any;
	const [base, , trend] = cfg.data.datasets;
	assert.equal(base.fill, "origin");
	assert.equal(base.prismSource, "A");
	assert.equal(trend.type, "line");
	assert.equal(trend.label, "A · kumuliert · Ø 2");
	assert.equal(trend.prismSource, "A");
	assert.equal(trend.fill, false);
	assert.equal(trend.datalabels.display, false);
	assert.equal(cfg.options.plugins?.legend?.display, undefined);
});

test("invalid options warn without changing the existing chart", () => {
	for (const bad of [{ movingAverage: 1 }, { movingAverage: 3.2 }, { cumulative: "false" }, { gaps: "none" }]) {
		const spec = { ...monthly, ...bad } as ChartSpec;
		assert.equal(specWarnings(spec, journal).length, 1);
		assert.deepEqual(table(spec), table(monthly));
	}
	assert.match(specWarnings({ stacked: true, movingAverage: 2 }, null)[0], /unstacked/);
	assert.match(specWarnings({ gaps: "break" }, null)[0], /group/);
	assert.match(specWarnings({ data: { datasets: [] }, cumulative: true }, null)[0], /row-based/);
	assert.match(specWarnings({ type: "pie", movingAverage: 2 }, null)[0], /row-based/);
});

test("offline lint points to the exact option line without reading vault data", () => {
	const result = lintNote("~~~viz chart\nsource: notes\nx: modified\ngroup: day\nmovingAverage: 0\ngaps: zero\n~~~");
	assert.equal(result.status, "warning");
	assert.equal(result.blocks[0].errors[0].line, 5);
});

test("long daily histories keep the latest KPI and recent dates", () => {
	const rows = [{ day: "2001-01-01", pages: 7 }, { day: "2026-01-01", pages: 3 }];
	const spec = { ...monthly, group: "day", limit: 2 };
	assert.deepEqual(chartTable(chartConfig(spec, rows)).rows, [["2025-12-31", 0], ["2026-01-01", 3]]);
	assert.equal(kpiValues(spec, rows, "2026-01-01").tiles[0].value, 3);
});

test("an explicitly filled series survives a limit with no recent observations", () => {
	const rows = [{ day: "2026-01-02", book: "A", pages: 8 }, { day: "2026-03-05", book: "B", pages: 7 }];
	const result = chartTable(chartConfig({ ...split, gaps: "zero", limit: 1 }, rows));
	assert.deepEqual(result.rows, [["2026-03", 0, 7]]);
});

test("goal label avoids the last marker and ignores skipped points", () => {
	const area = { left: 30, right: 310 };
	const data = [{ x: 310, y: 37 }, { x: 30, y: 37, skip: true }];
	assert.equal(referenceLabelSide(area, 39, 20, [{ data }]), "left");
	assert.equal(referenceLabelSide(area, 90, 20, [{ data }]), "right");
});

test("each average keeps the index of its own series for the color", () => {
	const cfg = chartConfig({ ...split, gaps: "zero", movingAverage: 2 }, journal) as any;
	const [a, b, avgA, avgB] = cfg.data.datasets;
	assert.deepEqual([a.label, b.label], ["A", "B"]);
	assert.deepEqual([avgA.prismColor, avgB.prismColor], [0, 1]);
});

test("a running total carries over periods without observations unless gaps says otherwise", () => {
	const rows = [
		{ d: "2026-01-05", b: "A", p: 3 }, { d: "2026-01-06", b: "B", p: 1 },
		{ d: "2026-02-05", b: "B", p: 2 }, { d: "2026-03-05", b: "A", p: 4 }, { d: "2026-03-06", b: "B", p: 1 },
	];
	const spec = { x: "d", y: "p", series: "b", group: "month", cumulative: true } as ChartSpec;
	assert.deepEqual(chartTable(chartConfig(spec, rows)).rows, [["2026-01", 3, 1], ["2026-02", 3, 3], ["2026-03", 7, 4]]);
	assert.deepEqual(chartTable(chartConfig({ ...spec, gaps: "break" }, rows)).rows, [["2026-01", 3, 1], ["2026-02", null, 3], ["2026-03", 7, 4]]);
	assert.deepEqual(chartTable(chartConfig({ ...spec, gaps: "skip" }, rows)).rows[1], ["2026-02", null, 3]);
	// An observed empty value is not a gap.
	const empty = rows.map((r) => (r.d === "2026-02-05" ? { ...r, b: "A", p: null } : r));
	assert.deepEqual(chartTable(chartConfig(spec, empty)).rows.map((r) => r[1]), [3, null, 7]);
	// Averages are empty for absent periods, so the default fill of avg does not invent a total of zero.
	const avg = [{ d: "2026-01-05", p: 4 }, { d: "2026-03-05", p: 6 }];
	assert.deepEqual(chartTable(chartConfig({ x: "d", y: "p", group: "month", aggregate: "avg", cumulative: true }, avg)).rows.map((r) => r[1]), [4, 4, 10]);
	assert.deepEqual(chartTable(chartConfig({ x: "d", y: "p", group: "month", aggregate: "avg", cumulative: true, gaps: "break" }, avg)).rows.map((r) => r[1]), [4, null, 10]);
});

test("a series without observations in the visible periods is dropped with or without trends", () => {
	const rows = [{ d: "2026-01-02", b: "A", p: 1 }, { d: "2026-02-01", b: "B", p: 5 }, { d: "2026-03-01", b: "B", p: 6 }];
	const spec = { x: "d", y: "p", series: "b", group: "month", limit: 1 } as ChartSpec;
	const names = (s: ChartSpec) => (chartConfig(s, rows) as any).data.datasets.map((d: any) => d.prismSource ?? d.label);
	assert.deepEqual(names(spec), ["B"]);
	assert.deepEqual(names({ ...spec, cumulative: true }), ["B"]);
	assert.deepEqual(names({ ...spec, movingAverage: 2 }), ["B", "B"]);
	assert.deepEqual(names({ ...spec, cumulative: true, gaps: "zero" }), ["A", "B"]);
});

test("totals and averages warn when sort changes their order, ascending by x is fine", () => {
	const warn = (spec: ChartSpec) => specWarnings({ x: "day", y: "pages", ...spec }, journal);
	assert.equal(warn({ cumulative: true, sort: "day" }).length, 0);
	assert.equal(warn({ movingAverage: 3, sort: "day" }).length, 0);
	assert.match(warn({ cumulative: true, sort: "-day" })[0], /"cumulative" follows the order set by "sort"/);
	assert.match(warn({ movingAverage: 3, sort: "pages" })[0], /"movingAverage" follows the order/);
	assert.equal(warn({ sort: "-day" }).length, 0);
	assert.equal(specWarnings({ cumulative: true, sort: "day" }, null).length, 0);
	assert.equal(specWarnings({ cumulative: true, sort: "-day" }, null).length, 1);
	assert.match(warn({ cumulative: true, aggregate: "avg" })[0], /adds up the avg/);
	assert.equal(warn({ cumulative: true, aggregate: "sum" }).length, 0);
});

test("histories beyond 5,000 periods leave out older rows instead of averaging across the jump", () => {
	const rows = [{ d: "2000-01-01", p: 7 }, { d: "2026-01-01", p: 3 }, { d: "2026-01-02", p: 4 }];
	const spec = { x: "d", y: "p", group: "day", movingAverage: 3 } as ChartSpec;
	const labels = (chartConfig(spec, rows) as any).data.labels as string[];
	assert.equal(labels.length, 5000);
	assert.ok(labels.every((l, i) => i === 0 || Date.parse(l) - Date.parse(labels[i - 1]) === 86400000));
	assert.equal(labels[labels.length - 1], "2026-01-02");
	assert.match(dataWarnings(spec, rows)[0], /fills at most 5000 periods, so rows before 2012-04-\d\d are left out/);
	assert.deepEqual(dataWarnings({ ...spec, gaps: "skip" }, rows), []);
	assert.deepEqual(dataWarnings({ ...spec, movingAverage: undefined }, rows.slice(1)), []);
});

test("a moving average does not keep the rounding error of a large value that left the window", () => {
	const run = (values: number[], size: number) => (chartConfig({ x: "i", y: "n", movingAverage: size }, values.map((n, i) => ({ i, n }))) as any).data.datasets[1].data;
	assert.deepEqual(run([1e16, 1, 1, 1], 2), [null, 5e15, 1, 1]);
	assert.equal(run([1e9, 0.01, 0.02, 0.03, 0.04], 3)[3], (0.01 + 0.02 + 0.03) / 3);
});

test("gaps names the chart type when it does not apply, and group only when that is missing", () => {
	assert.match(specWarnings({ type: "kpi", group: "month", gaps: "zero" }, null)[0], /row-based/);
	assert.doesNotMatch(specWarnings({ type: "pie", group: "month", gaps: "zero" }, null)[0], /needs group/);
	assert.match(specWarnings({ type: "bar", gaps: "zero" }, null)[0], /needs group/);
});

test("a moving average larger than the data warns, a lone running total keeps its legend", () => {
	const rows = [1, 2, 3].map((n, i) => ({ i, n }));
	assert.match(dataWarnings({ x: "i", y: "n", movingAverage: 10 }, rows)[0], /is 10 but the chart has only 3 points/);
	assert.deepEqual(dataWarnings({ x: "i", y: "n", movingAverage: 3 }, rows), []);
	assert.deepEqual(dataWarnings({ x: "i", y: "n", movingAverage: 10, limit: 2 }, rows).length, 1);
	const legend = (spec: ChartSpec) => (chartConfig({ x: "i", y: "n", ...spec }, rows) as any).options.plugins?.legend?.display;
	assert.equal(legend({ cumulative: true }), undefined);
	assert.equal(legend({}), false);
});

test("years below 100 keep their labels, leap days and weeks", () => {
	assert.equal(periodOf("0050-01-03", "month"), "0050-01");
	assert.equal(periodOf("0050-01-03", "week"), "0050-W01");
	assert.equal(periodOf("0050-05-05", "quarter"), "0050-Q2");
	assert.equal(periodOf("0050-05-05", "year"), "0050");
	assert.ok(isoDay("0004-02-29") && isoDay("0000-02-29") && !isoDay("0001-02-29"));
	assert.deepEqual(periodRange("0050-01", "0050-04", "month"), ["0050-01", "0050-02", "0050-03", "0050-04"]);
});

test("a chart canvas is described by type, title, points and series, in English and German", () => {
	const cfg = chartConfig({ ...monthly, title: "Pages", movingAverage: 2 }, journal);
	assert.equal(chartDescription({ ...monthly, type: "bar", title: "Pages" }, cfg, "en"), "Bar chart: Pages. 3 points. Series: pages, pages · MA 2.");
	assert.equal(chartDescription({ ...monthly, type: "hbar" }, cfg, "de-DE"), "Horizontales Balkendiagramm. 3 Punkte. Datenreihen: pages, pages · Ø 2.".replace("Ø 2", "MA 2"));
});

test("a note package names a too long title", () => {
	const pack = (title: string) => JSON.stringify({ format: "prism-note/1", title, views: [{ kind: "chart", spec: { rows: [{ a: 1 }] } }] });
	assert.equal(readNote(pack("x".repeat(120))).title.length, 120);
	assert.throws(() => readNote(pack("x".repeat(121))), /title of up to 120 characters/);
});
