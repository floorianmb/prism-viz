import { test } from "node:test";
import assert from "node:assert/strict";
import {
	agentBrief,
	cleanWidget,
	customDoc,
	maxBytes,
	pack,
	preset,
	readPack,
	reorder,
	startBoard,
	templates,
	type Kind,
} from "../src/home/model";
import { communityNotes, noteMarkdown, readNote, snapshotView } from "../src/home/community";
import { publicText, localSpec, renderLive } from "../src/liveDocument";
import { scanTables } from "../src/noteEdit";
import { replaceBody, tableRef } from "../src/studioSource";

test("every widget template round-trips", () => {
	const widgets = (Object.keys(templates) as Kind[]).map(preset);
	const data = pack("Home", widgets, "Evergreen");
	assert.deepEqual(readPack(JSON.stringify(data)), data);
	assert.equal(data.widgets.length, 15);
});
test("widget exports omit local identity, drafts and runtime state", () => {
	const board = startBoard();
	const json = JSON.stringify(
		pack("Home", [...board.tiles, { ...preset("scratch"), draft: "PRIVATE", text: "PRIVATE", until: 99, days: [1] }])
	);
	assert.doesNotMatch(json, /PRIVATE|"id"|"draft"|"days"|"until"/);
	assert.equal(new Set(board.tiles.map((t) => t.id)).size, board.tiles.length);
});
test("move before/after preserves original order for undo", () => {
	const items = ["a", "b", "c"];
	assert.deepEqual(reorder(items, 0, 2), ["b", "c", "a"]);
	assert.deepEqual(reorder(items, 2, 0), ["c", "a", "b"]);
	assert.deepEqual(reorder(items, 1, -1), items);
	assert.deepEqual(items, ["a", "b", "c"]);
});
test("reject unknown widget, unsafe folder, invalid bounds and oversized input", () => {
	for (const v of [
		{ kind: "constructor" },
		{ kind: "__proto__" },
		{ kind: "timer", target: -1 },
		{ kind: "custom", html: false },
		{ kind: "tasks", folder: "../parent" },
		{ kind: "daily", folder: ".obsidian" },
		{ kind: "counter", span: 4 },
		{ kind: "linked", block: 0 },
	])
		assert.throws(() => cleanWidget(v));
	assert.throws(() => readPack("x".repeat(maxBytes + 1)), /512/);
	assert.throws(() => readPack('{"format":"prism-home/1","widgets":[],"title":"bad"}'));
	assert.throws(() => pack("x", Array(37).fill(preset("clock"))));
});
test("custom scripts are guarded and receive a CSP before any user code", () => {
	const html = customDoc("<script>while(true){}</script>", true, "<malicious>");
	assert.ok(html.indexOf("default-src 'none'") < html.indexOf("<script>"));
	assert.match(html, /__prismLoop\(\d+\)/);
	assert.doesNotMatch(html, /malicious|allow-same-origin/);
	assert.match(agentBrief("My idea"), /My idea[\s\S]*prism-home\/1/);
});
test("Studio touches only the selected fenced body and preserves CRLF", () => {
	const text = "before\r\n~~~viz chart\r\ntype: line\r\n~~~\r\nafter";
	const change = (source: string, body: string) => replaceBody(source, { start: 2, end: 4 }, "~~~viz chart\r", "type: line", body);
	assert.equal(change(text, "type: bar\nx: Day"), text.replace("type: line", "type: bar\r\nx: Day"));
	assert.throws(() => change(text.replace("line", "area"), "type: bar"), /changed/);
	assert.throws(() => change(text, "title: |\n  ~~~"), /fence/);
	assert.throws(() => change(text.replace("chart", "table"), "type: bar"), /changed/);
});
const source = "# Books\n\n| Book | Price |\n| --- | --- |\n| Dune | 12,5 |\n\n^books";
test("live document resolves all local table syntaxes and rejects vault-dependent specs", () => {
	assert.equal(tableRef("#0"), 0);
	for (const key of ["^books", "#0", "table: Books"]) {
		const data = localSpec({ source: key, folder: "Private", tag: "personal" }, scanTables(source));
		assert.deepEqual(data?.spec, { source: "#0" });
		assert.equal(data?.tables[0].rows[0][0], "Dune");
	}
	for (const key of ["tasks", "notes", "links", "secret.csv", "^missing"])
		assert.equal(localSpec({ source: key }, scanTables(source)), null);
});
test("offline host escapes note content, frame attributes, script boundaries and excludes comments", () => {
	const text = publicText("---\nsecret: x\n---\n# <img onerror=alert()>\n%%private%%\n<!-- invisible -->\n\n~~~js\nunsafe\n~~~");
	const html = renderLive("a<b", text, [{ start: 5, end: 7, title: '"><img src=x>', html: '"><svg>', tables: ["</script>"] }], false);
	assert.doesNotMatch(html, /secret|private|invisible|unsafe\n|<img |<svg>/);
	assert.match(html, /sandbox="allow-scripts"/);
	assert.equal(html.match(/<\/script>/g)?.length, 1);
});
test("sharing note templates snapshots typed rows, keeps linked filters and omits the vault", () => {
	const resolved = localSpec({ source: "^books", filter: { Book: "$shared.book" } }, scanTables(source));
	assert.ok(resolved);
	const view = snapshotView(resolved, false);
	assert.deepEqual(view.spec.filter, { Book: "$shared.book" });
	assert.equal(view.spec.rows[0].Price, 12.5);
	assert.equal(view.spec.source, undefined);
	for (const pack of communityNotes) assert.deepEqual(readNote(JSON.stringify(pack)), pack);
});
test("note import never accepts executable fences or vault paths", () => {
	const build = (v: unknown) => readNote(JSON.stringify({ format: "prism-note/1", title: "Example", views: [v] }));
	for (const v of [
		{ kind: "chart", spec: { source: "notes" } },
		{ kind: "raw", spec: { rows: [] } },
		{ kind: "chart", spec: { rows: [], geo: "a.json" } },
		{ kind: "table", spec: { rows: [{ constructor: 1 }] } },
	])
		assert.throws(() => build(v));
	const safe = noteMarkdown(build({ kind: "chart", spec: { rows: [{ x: "\n```\n<!-- prism: web -->" }] } }));
	assert.equal(safe.match(/```/g)?.length, 2);
	assert.doesNotMatch(safe, /<!--/);
});
test("custom settings survive sharing without any runtime fields", () => {
	const value = cleanWidget({
		kind: "custom",
		html: "<output></output>",
		controls: {
			label: { label: "Button", value: "Start", unused: true },
			goal: { label: "Daily goal", value: 0 },
			visible: { label: "Show total", value: false },
		},
	});
	assert.deepEqual(readPack(JSON.stringify(pack("Starter", [value]))).widgets[0].controls, {
		label: { label: "Button", value: "Start" },
		goal: { label: "Daily goal", value: 0 },
		visible: { label: "Show total", value: false },
	});
	assert.equal(cleanWidget({ kind: "custom", html: "old widget" }).controls, undefined);
	assert.equal(cleanWidget({ kind: "timer", controls: value.controls }).controls, undefined);
});
test("custom settings reject reserved keys, nested objects and excess fields", () => {
	for (const controls of [
		{ constructor: { label: "Text", value: 1 } },
		{ "bad key": { label: "Text", value: "Hello" } },
		{ name: { value: 3 } },
		{ goal: { label: "Goal", value: {} } },
		{ goal: { label: "Goal", value: Infinity } },
		Object.fromEntries(Array.from({ length: 13 }, (_, i) => ["control" + i, { label: "Label", value: 1 }])),
	]) {
		assert.throws(() => cleanWidget({ kind: "custom", html: "x", controls }));
	}
});
test("custom settings become text and cannot break out of the config script", () => {
	const html = customDoc(
		"<output data-prism-text='message'></output>",
		true,
		"#228575",
		{ dark: true, palette: [], vars: { "--text-muted": "#999", "--bad": "</style><script>leak()" } },
		{ message: { label: "Message", value: "</script><img src=x onerror=alert()>" } }
	);
	assert.equal(html.match(/<script>/g)?.length, 1);
	assert.equal(html.match(/<\/script>/g)?.length, 1);
	assert.match(html, /--accent:#228575/);
	assert.match(html, /--text-muted:#999/);
	assert.match(html, /window.prismWidget/);
	assert.match(html, /\.kpi/);
	assert.doesNotMatch(html, /<img|leak\(\)/);
	assert.match(agentBrief("Make a tracker"), /prismWidget/);
});
