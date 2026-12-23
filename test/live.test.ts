import { test } from "node:test";
import assert from "node:assert/strict";
import { PRISM_PAGE, buildLive, liveSlot, localSpec, omittedText, publicText, renderLive } from "../src/liveDocument";
import { scanTables } from "../src/noteEdit";
import { formatSpec, locateBlock, replaceBody, sameSpec } from "../src/studioSource";

test("comment markers inside code do not hide the rest of the note", () => {
	const note = ["```mermaid", "graph TD", "  %% the flow", "  A-->B", "```", "Use `%%` or `<!--` for comments.", "Visible %%hidden%% end", "```viz chart", "type: bar", "```", "After"].join("\n");
	const text = publicText(note);
	assert.equal(text.split("\n").length, note.split("\n").length);
	assert.match(text, /%% the flow/);
	assert.match(text, /Use `%%` or `<!--` for comments\./);
	assert.match(text, /Visible  end/);
	assert.match(text, /type: bar\n```\nAfter$/);
	// Outside code an unclosed comment still hides the rest, and multi-line comments keep the line count.
	assert.equal(publicText("a\n%%\nsecret\n%%\nb"), "a\n\n\n\nb");
	assert.equal(publicText("a\n<!-- secret\nmore"), "a\n\n");
	assert.equal(publicText("x <!-- prism: height=200 --> y"), "x <!-- prism: height=200 --> y");
});

test("Studio keeps the indentation of a block inside a list item", () => {
	const note = ["- Sales", "  ```viz chart", "  type: bar", "  rows:", "    - a: 1", "  ```", "- next"].join("\n");
	const indented = ["  type: bar", "  rows:", "    - a: 1"].join("\n");
	const dedented = ["type: bar", "rows:", "  - a: 1"].join("\n");
	for (const original of [indented, dedented]) {
		const out = replaceBody(note, { start: 2, end: 6 }, "  ```viz chart", original, "type: line\nrows:\n  - a: 1");
		assert.equal(out, ["- Sales", "  ```viz chart", "  type: line", "  rows:", "    - a: 1", "  ```", "- next"].join("\n"));
	}
});

test("Studio finds a block again after the lines above it changed", () => {
	const block = (start: number, source: string, title: string) => ({ source, lines: { start, end: start + 2 }, options: { title } });
	const blocks = [block(3, "type: bar", "A"), block(9, "type: line", "B"), block(15, "type: line", "C")];
	assert.equal(locateBlock(blocks, block(5, "type: line", "B")), blocks[1]);
	assert.equal(locateBlock(blocks, block(1, "type: line", "C")), blocks[2]);
	assert.equal(locateBlock(blocks, block(5, "type: pie", "B")), undefined);
});

test("live documents render lists, tasks, quotes, callouts, rules and code, and count what they leave out", () => {
	const note = [
		"- one",
		"- [x] done",
		"- [ ] open",
		"1. first",
		"> [!warning] Careful",
		"> body text",
		"> plain quote",
		"---",
		"```js",
		"const a = '<b>';",
		"```",
		"![[photo.png]] and ![[Other note]] and ![chart](https://x.test/a.png)",
		"$$",
		"x^2",
		"$$",
	].join("\n");
	const { html, omitted } = buildLive("t", note, [], false);
	assert.match(html, /<ul><li>one<\/li><li><label><input type="checkbox" disabled checked>done<\/label><\/li><li><label><input type="checkbox" disabled>open<\/label><\/li><\/ul>\n<ol><li>first<\/li><\/ol>/);
	assert.match(html, /<blockquote data-callout="warning"><p><strong>Careful<\/strong><\/p><p>body text<br>plain quote<\/p><\/blockquote>/);
	assert.match(html, /<hr>/);
	assert.match(html, /<pre><code class="language-js">const a = '&lt;b&gt;';<\/code><\/pre>/);
	assert.doesNotMatch(html, /x\^2|https:\/\/x\.test/);
	assert.deepEqual(omitted, { images: 2, embeds: 1, formulas: 1, views: 0 });
	assert.equal(omittedText(omitted), "2 images, 1 embedded file and 1 formula are left out.");
	assert.equal(omittedText({ images: 0, embeds: 0, formulas: 1, views: 0 }), "1 formula is left out.");
	assert.equal(omittedText({ images: 0, embeds: 0, formulas: 0, views: 0 }), "");
});

test("literal markers and escaped labels stay distinct from omitted images in Live exports", () => {
	const note = "\u00010\u0001 \uFFFC0\uFFFC **before ![<img>](private.png) after** ![[folder/Note|alias]]";
	const { html, omitted } = buildLive("t", note, [], false);
	assert.ok(html.includes('\u00010\u0001 \uFFFC0\uFFFC before <span class="omitted">Image left out: &lt;img&gt;</span> after <span class="omitted">Embed left out: Note</span>'));
	assert.doesNotMatch(html, /private\.png|folder\/Note|<img>/);
	assert.equal(omitted.images, 1);
	assert.equal(omitted.embeds, 1);
});

test("live documents store shared code once and keep each view sandboxed", () => {
	const view = (n: number) => `<script>${liveSlot("ab12", "prelude")}</script><script>${liveSlot("ab12", "chart")}</script>${n}`;
	const parts = [0, 1, 2].map((n) => ({ start: n * 3 + 1, end: n * 3 + 3, title: "V" + n, html: view(n) }));
	const note = ["```viz chart", "a: 1", "```", "```viz chart", "a: 2", "```", "```viz chart", "a: 3", "```"].join("\n");
	const code = { prelude: "PRELUDE_CODE</script>$&", chart: "CHART_CODE" };
	const { html } = buildLive("t", note, parts, false, { shared: { nonce: "ab12", code } });
	assert.equal(html.split("CHART_CODE").length, 2);
	assert.equal(html.split("PRELUDE_CODE").length, 2);
	assert.match(html, /PRELUDE_CODE\\x3C\/script>\$&<\/script>/);
	assert.equal(html.match(/sandbox="allow-scripts"/g)?.length, 3);
	assert.match(html, /default-src 'none'/);
});

test("a table named in rows is a local source", () => {
	const source = "# Books\n\n| Book | Price |\n| --- | --- |\n| Dune | 12,5 |\n\n^books";
	for (const rows of ["^books", "#0", "table: Books"]) {
		const data = localSpec({ rows, x: "Book" }, scanTables(source));
		assert.deepEqual(data?.spec, { x: "Book", source: "#0" });
		assert.equal(data?.tables[0].rows[0][0], "Dune");
	}
});

test("Studio keeps key order, JSON bodies and one row per line", () => {
	const yaml = (v: unknown) => Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${JSON.stringify(x)}\n`).join("");
	const rows = [{ month: "Jan", sales: 3 }, { month: "Feb", sales: 5 }];
	const initial = { type: "bar", rows, x: "month" };
	const edited = { rows, x: "month", type: "line", stacked: true };
	const body = formatSpec(edited, initial, "type: bar\nrows: ...", yaml);
	assert.deepEqual(body.split("\n"), ['type: "line"', "rows:", '  - {"month":"Jan","sales":3}', '  - {"month":"Feb","sales":5}', 'x: "month"', "stacked: true"]);
	const json = formatSpec(edited, initial, '# <!-- prism: chart -->\n{"type": "bar"}', yaml);
	assert.deepEqual(JSON.parse(json), { type: "line", rows, x: "month", stacked: true });
	assert.equal(json.split("\n").length, 9);
	assert.ok(sameSpec({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
	assert.ok(!sameSpec({ a: [1, 2] }, { a: [2, 1] }));
});

test("private comments stay out of the file after code that starts inside a list item or quote", () => {
	const cases = [
		"- ```js\n  let a = 1;\n  ```\n\n%% secret %%\n\nend",
		"1. ~~~\n   text\n   ~~~\n\n<!-- secret -->\n\nend",
		"```inline``` code\n\n%% secret %%\n\nend",
		"- ```js\n  never closed\n\nnext paragraph %% secret %%\n\nend",
		"> ```js\n> never closed\n\n%% secret %%\n\nend",
	];
	for (const note of cases) {
		const text = publicText(note);
		assert.ok(!text.includes("secret"), note);
		assert.ok(text.endsWith("end"), note);
		assert.equal(text.split("\n").length, note.split("\n").length);
		assert.match(renderLive("t", text, [], false), /<p>end<\/p>/, note);
	}
	assert.ok(publicText("> ```mermaid\n> %% a Mermaid note\n> ```\n\nend").endsWith("end"));
	assert.match(renderLive("t", "- ```js\n  let a = 1;\n  ```\n- next", [], false), /<pre><code class="language-js">let a = 1;<\/code><\/pre>/);
});

test("a live document links to Prism at the end, unless the author turned the credit off", () => {
	const on = buildLive("t", "Text", [], false).html;
	assert.equal(on.split(PRISM_PAGE).length, 2);
	assert.match(on, /<\/main><footer><a href="https:\/\/community\.obsidian\.md\/plugins\/prism-viz" target="_blank" rel="noopener noreferrer">Made with Prism for Obsidian<\/a><\/footer>/);
	const off = buildLive("t", "Text", [], false, { credit: false }).html;
	assert.doesNotMatch(off, /Prism for Obsidian|community\.obsidian\.md|Prism ·/);
	assert.match(off, /<header><strong>Live document<\/strong>/);
});
