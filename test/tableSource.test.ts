import { test } from "node:test";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { snapshotView } from "../src/home/community";
import { lintNote } from "../src/lint";
import { localSpec } from "../src/liveDocument";
import { scanTables } from "../src/noteEdit";
import { chartConfig, specWarnings } from "../src/runtime/chartSpec";
import { linkHint, specSource, tableColumns, tableRef, tableRows, turnRows } from "../src/tableSource";

const TABLE = "# Costs\n\n| Item | Jan | Feb |\n| --- | --- | --- |\n| Rent | 900 € | 950 € |\n| Start | 2026-01-01 | 2026-02-01 |\n\n^costs\n";
const [table] = scanTables(TABLE);

test("tableRef: tables of this note and of linked notes", () => {
	assert.deepEqual(tableRef(" ^costs "), { ref: "^costs" });
	assert.deepEqual(tableRef("#2"), { ref: 2 });
	assert.deepEqual(tableRef("table: My costs"), { ref: "My costs" });
	assert.deepEqual(tableRef("[[Budget#^costs]]"), { note: "Budget", ref: "^costs" });
	assert.deepEqual(tableRef("[[Budget]]^costs"), { note: "Budget", ref: "^costs" });
	assert.deepEqual(tableRef("[[Home/Budget 2026|Budget]] #1"), { note: "Home/Budget 2026", ref: 1 });
	assert.deepEqual(tableRef("[[Budget#Year#Costs]]"), { note: "Budget", ref: "Costs" });
	assert.deepEqual(tableRef("[[Budget]] table: Costs"), { note: "Budget", ref: "Costs" });
	assert.deepEqual(tableRef("[[Budget]]#0"), { note: "Budget", ref: 0 });
	assert.deepEqual(tableRef("[[Budget]]"), { note: "Budget", ref: 0 });
	assert.deepEqual(tableRef("[[#^costs]]"), { ref: "^costs" });
	for (const other of ["notes", "tasks", "data/a.csv", "", undefined, 3, []]) assert.equal(tableRef(other), null);
});

test("a link without quotes works where YAML can read it, else the error says what to do", () => {
	const read = (yaml: string) => tableRef(specSource(parse(yaml) as object));
	assert.deepEqual(read("source: [[Budget#^costs]]"), { note: "Budget", ref: "^costs" });
	assert.deepEqual(read('rows: "[[Budget]]^costs"'), { note: "Budget", ref: "^costs" });
	assert.deepEqual(specSource({ rows: [{ a: 1 }] }), [{ a: 1 }]);
	assert.throws(() => read("source: [[Budget]]^costs"));
	assert.match(linkHint("type: bar\nsource: [[Budget]]^costs"), /quotes/);
	assert.equal(linkHint("source: ^costs"), "");
});

test("layout: rows turns the table before its values are typed", () => {
	const rows = tableRows(table, true);
	assert.deepEqual(rows.columns, ["Item", "Rent", "Start"]);
	assert.deepEqual([...rows], [
		{ Item: "Jan", Rent: 900, Start: "2026-01-01" },
		{ Item: "Feb", Rent: 950, Start: "2026-02-01" },
	]);
	assert.deepEqual(tableColumns(table, true), rows.columns);
	assert.deepEqual(tableColumns(table), ["Item", "Jan", "Feb"]);
	const config = chartConfig({ type: "line", layout: "rows" }, rows) as { data: { labels: unknown[]; datasets: { label: string; data: unknown[] }[] } };
	assert.deepEqual(config.data.labels, ["Jan", "Feb"]);
	assert.deepEqual(config.data.datasets.map((d) => [d.label, d.data]), [["Rent", [900, 950]]]);
	// Nameless and repeated rows still get a column each.
	const [odd] = scanTables("| | A |\n|---|---|\n| x | 1 |\n| x | 2 |\n| | 3 |");
	assert.deepEqual([...tableRows(odd, true)], [{ col1: "A", x: 1, x_2: 2, col4: 3 }]);
	assert.deepEqual([...turnRows([{ k: "a", n: 1, m: 2 }, { k: "b", n: 3 }], ["k", "n", "m"])], [{ k: "n", a: 1, b: 3 }, { k: "m", a: 2, b: null }]);
});

test("layout is checked, a pie draws one ring per listed column", () => {
	assert.match(specWarnings({ layout: "row" }, null).join(), /layout must be "columns" or "rows"/);
	assert.match(specWarnings({ layout: "rows", data: { datasets: [] } }, null).join(), /does not apply to data/);
	assert.deepEqual(specWarnings({ layout: "rows" }, null), []);
	const rings = (y?: string | string[]) => (chartConfig({ type: "pie", y }, [{ k: "a", n: 1, m: 2 }]) as { data: { datasets: { label: string }[] } }).data.datasets.map((d) => d.label);
	assert.deepEqual(rings(["n", "m"]), ["n", "m"]);
	assert.deepEqual(rings("m"), ["m"]);
	assert.deepEqual(rings(), ["n"]);
});

test("the linter finds linked notes, their tables and turned columns", () => {
	const block = (...lines: string[]) => ["```viz chart", "type: bar", ...lines, "```"].join("\n");
	const files = { readText: (p: string) => (p === "Home/Budget.md" ? TABLE : null) };
	const errors = (text: string, path = "Home/Plan.md") => lintNote(text, files, path).blocks.flatMap((b) => b.errors);
	assert.deepEqual(errors(block('source: "[[Budget#^costs]]"', "x: Item", "y: Jan")), []);
	assert.deepEqual(errors(block('source: "[[Home/Budget]]"', "layout: rows", "y: Rent"), "Other.md"), []);
	assert.match(errors(block('source: "[[Budget#^costs]]"', "layout: rows", "y: Jan"))[0].message, /column "Jan" not found \(columns: Item, Rent, Start\)/);
	const [missing] = errors(block('source: "[[Budget#^nope]]"'));
	assert.equal(missing.kind, "error");
	assert.equal(missing.line, 3);
	assert.match(missing.message, /\[\[Budget\]\].*"\^nope".*\^costs/);
	// A note the linter cannot find may still exist for Obsidian.
	assert.deepEqual(errors(block('source: "[[Elsewhere#^x]]"', "y: Jan")), []);
	assert.match(errors(block("source: [[Budget]]^costs"))[0].message, /Put quotes around the note link/);
	assert.deepEqual(errors(TABLE + block("source: ^costs", "layout: rows", "y: Rent")), []);
});

test("live documents and shared notes carry linked tables, but never guess one", () => {
	const spec = { source: "[[Budget#^costs]]", layout: "rows", y: "Rent" };
	assert.equal(localSpec(spec, scanTables(TABLE)), null);
	const data = localSpec(spec, [], scanTables(TABLE));
	assert.deepEqual(data?.spec, { source: "#0", layout: "rows", y: "Rent" });
	assert.ok(data);
	const view = snapshotView(data, true);
	assert.deepEqual(Object.keys(view.spec).sort(), ["rows", "y"]);
	assert.equal((view.spec.rows as { Rent: number }[])[1].Rent, 950);
});
