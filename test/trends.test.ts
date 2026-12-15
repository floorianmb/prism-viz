import { test } from "node:test";
import assert from "node:assert/strict";
import { ChartSpec, chartConfig, chartTable, referenceLabelSide, specWarnings } from "../src/runtime/chartSpec";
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
