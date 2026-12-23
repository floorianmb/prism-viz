import { themeToCss, type ThemeSnapshot } from "./protocol";
import { escapeHtml, escapeScript, scriptJson } from "./util";
import { scanTables } from "./noteEdit";
import { lookupTable, plainCell } from "./noteInfo";
import { specSource, tableRef } from "./tableSource";

/** Quote and list markers in front of a line's text. */
const PREFIX = /^(?:\s*(?:>|[-*+](?=\s)|\d+[.)](?=\s)))*\s*/;
/** Opening fence. No backtick may follow a backtick fence: "```a``` b" is inline code. */
const FENCE = /^(`{3,}(?=[^`]*$)|~{3,})(.*)$/;
/**
 * The code block that opens on line `i`, or null. A fence can start right after
 * a list marker ("- ```js"): missing it would turn its closing fence into an
 * opening one, and private comments further down into code.
 */
export function codeAt(lines: string[], i: number) {
	const prefix = PREFIX.exec(lines[i])?.[0] ?? "";
	const open = FENCE.exec(lines[i].slice(prefix.length));
	if (!open) return null;
	const quoted = prefix.includes(">");
	const item = !quoted && !!prefix.trim();
	const done = (last: number, closed: boolean) => ({ info: open[2].trim(), indent: prefix.length, last, closed });
	for (let n = i + 1; n < lines.length; n++) {
		// The end of the quote or list item also ends a block that was never closed.
		if (quoted && !/^\s*>/.test(lines[n])) return done(n - 1, false);
		if (item && lines[n].trim() && (/^\s*/.exec(lines[n])?.[0].length ?? 0) < prefix.trimEnd().length) return done(n - 1, false);
		const close = /^(`{3,}|~{3,})$/.exec((quoted ? lines[n].replace(/^(?:\s*>)+/, "") : lines[n]).trim())?.[1];
		if (close && close[0] === open[1][0] && close.length >= open[1].length) return done(n, true);
	}
	return done(lines.length - 1, false);
}
/** End of the code span starting at `i`, or just past its backticks when it is never closed. */
function codeSpanEnd(line: string, i: number) {
	let run = 0;
	while (line[i + run] === "`") run++;
	let j = i + run;
	while (j < line.length) {
		const k = line.indexOf("`", j);
		if (k < 0) break;
		let e = k;
		while (line[e] === "`") e++;
		if (e - k === run) return e;
		j = e;
	}
	return i + run;
}

/**
 * Removes frontmatter, %% comments %% and <!-- comments --> and keeps every other
 * line where it was. In code fences and inline code these are text, not comments:
 * a Mermaid "%%" must not hide the rest of the note. Outside code an unclosed
 * comment still hides everything after it, as in Obsidian.
 */
export function publicText(markdown: string) {
	const body = markdown.replace(/^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/, "");
	const out: string[] = [];
	const lines = body.split("\n");
	let comment = "";
	for (let n = 0; n < lines.length; n++) {
		const line = lines[n];
		const code = comment ? null : codeAt(lines, n);
		if (code) {
			out.push(...lines.slice(n, code.last + 1));
			n = code.last;
			continue;
		}
		let kept = "";
		let i = 0;
		while (i < line.length) {
			if (comment) {
				const end = line.indexOf(comment, i);
				if (end < 0) break;
				i = end + comment.length;
				comment = "";
			} else if (line[i] === "`") {
				const end = codeSpanEnd(line, i);
				kept += line.slice(i, end);
				i = end;
			} else if (line.startsWith("%%", i) || line.startsWith("<!--", i)) {
				const hint = /^<!--\s*prism:.*?-->/i.exec(line.slice(i));
				if (hint) kept += hint[0];
				else comment = line.startsWith("%%", i) ? "%%" : "-->";
				i += hint ? hint[0].length : comment === "%%" ? 2 : 4;
			} else kept += line[i++];
		}
		out.push(kept);
	}
	return out.join("\n");
}

/**
 * The spec with everything it needs, for a file or package outside the vault, or null when that
 * is not possible. `linked`: the tables of the note its source links to, if it links to one.
 */
export function localSpec(input: Record<string, unknown>, tables: ReturnType<typeof scanTables>, linked?: ReturnType<typeof scanTables> | null) {
	const { folder, tag, source: _source, ...spec } = input;
	if (spec.geo || spec.type === "map") return null;
	const src = specSource(input);
	if (spec.data) return { spec, tables: [] };
	if (Array.isArray(src)) return { spec: { ...spec, rows: src }, tables: [] };
	// The runtime reads `rows ?? source`, so `rows: ^id` names a note table too.
	const ref = tableRef(src);
	const table = ref && lookupTable(ref.note ? (linked ?? []) : tables, ref.ref);
	if (!table) return null;
	delete spec.rows;
	return { spec: { ...spec, source: "#0" }, tables: [{ header: table.header, rows: table.rows, index: 0, lines: table.lines }] };
}

export type LivePart = { start: number; end: number; title: string; html?: string; tables?: unknown[] };
/** Note content the offline file cannot show. */
export type LiveOmitted = { images: number; embeds: number; formulas: number; views: number };
/**
 * Code every view needs (prelude, libraries) is stored once per file. Each
 * view's document holds liveSlot(nonce, name) instead; the reader puts the code back.
 */
export type LiveShared = { nonce: string; code: Record<string, string> };
export function liveSlot(nonce: string, name: string) {
	return `__prism_${nonce}_${name}__`;
}
export type LiveOptions = {
	theme?: ThemeSnapshot;
	shared?: LiveShared;
	lang?: string;
	/** Name Prism in the file and link to its plugin page. Readers often have no other way to find out what made it. */
	credit?: boolean;
};
/** Plugin page the credit line of a live document links to. */
export const PRISM_PAGE = "https://community.obsidian.md/plugins/prism-viz";

const css = `
*{box-sizing:border-box}body{margin:0 auto;padding:24px clamp(14px,5vw,56px) 90px;max-width:970px;font:16px/1.6 system-ui,sans-serif;background:#f7f7fa;color:#242537}
body.dark{background:#1b1b20;color:#edeef6}h1,h2,h3{letter-spacing:-.03em;line-height:1.2;margin:1.4em 0 .6em}h1{font-size:clamp(30px,5vw,48px)}
header{display:flex;align-items:center;gap:12px;border-bottom:1px solid #8884;padding-bottom:14px}header strong{flex:1}
button{color:inherit;border:1px solid #8886;border-radius:8px;background:transparent;padding:7px 12px;cursor:pointer}
section,details{margin:18px 0;padding:16px;background:#fff;border-radius:16px;border:1px solid #8883;overflow:auto}
.dark section,.dark details{background:#242429}iframe{display:block;width:100%;border:0;height:300px}section h3{margin:0 0 12px;font-size:16px}
summary{cursor:pointer}table{width:100%;border-collapse:collapse;font-size:14px;margin:12px 0}td,th{padding:7px 11px;text-align:left;border-bottom:1px solid #8884}small{opacity:.75}
body,body.dark{background:var(--background-secondary,Canvas);color:var(--text-normal,CanvasText);font-family:var(--font-interface,system-ui)}
body.dark{color-scheme:dark}
header{flex-wrap:wrap;gap:8px}
header strong{min-width:120px;font-size:14px}
button{border-radius:9px;font:500 13px var(--font-interface,system-ui);min-height:32px;background:var(--interactive-normal,transparent);border-color:var(--background-modifier-border,#8885)}
button:hover{background:var(--interactive-hover,#8882)}
button[aria-pressed=true]{background:var(--interactive-accent,#7855cb);color:var(--text-on-accent,#fff)}
section,details,.dark section,.dark details{background:var(--background-primary,Canvas);border-color:var(--background-modifier-border,#8884);border-radius:14px}
p,li,h1,h2,h3,small{overflow-wrap:anywhere}body.focus main>:not(section){display:none}
blockquote{margin:16px 0;padding:2px 16px;border-left:3px solid var(--interactive-accent,#7855cb);background:var(--background-primary,transparent);border-radius:0 10px 10px 0}
pre{margin:16px 0;padding:12px 14px;overflow:auto;border-radius:10px;background:var(--background-primary,#8881);border:1px solid var(--background-modifier-border,#8883);font:13px/1.5 var(--font-monospace,ui-monospace,monospace)}
hr{border:0;border-top:1px solid var(--background-modifier-border,#8885);margin:24px 0}
li>label{display:inline-flex;gap:.5em;align-items:baseline}.omitted{opacity:.7;font-style:italic}
footer{margin-top:40px;padding-top:14px;border-top:1px solid var(--background-modifier-border,#8884);font-size:13px;text-align:center}
footer a{color:var(--text-muted,inherit);text-underline-offset:3px}footer a:hover{color:var(--text-normal,inherit)}
`;
// The offline host only answers data already included in this file. No Obsidian APIs.
const reader = `
const shared=Object.create(null), frames=Array.from(document.querySelectorAll("iframe"));
const send=(f,m)=>f.contentWindow.postMessage({...m,__prism:1,token:f.dataset.id},"*");
// As in Obsidian, the frame that changed a value has already applied it.
function sync(key,from){for(const f of frames)if(f!==from)send(f,{type:"shared",shared,key});}
window.addEventListener("message",e=>{
 const m=e.data, f=frames.find(n=>n.contentWindow===e.source);
 if(!f||!m||m.__prism!==1||m.token!==f.dataset.id)return;
 if((m.type==="height"||m.type==="ready")&&m.height>0)f.style.height=Math.min(8000,Math.ceil(m.height)+3)+"px";
 if(m.type==="ready"){f.dataset.ready="true";if(Object.keys(shared).length)send(f,{type:"shared",shared});}
 if(m.type==="error")f.nextElementSibling.textContent=String(m.error&&m.error.message).slice(0,250);
 if(m.type!=="request")return;
 let result,ok=true;
 switch(m.method){
  case "note":result={tables:tables[f.dataset.id],links:[],tasks:[],headings:[]};break;
  case "sharedSet":shared[m.key]=m.value;sync(m.key,f);break;
  case "sharedDelete":delete shared[m.key];sync(m.key,f);break;
  case "stateSet":case "stateDelete":break;
  default:ok=false;
 }
 send(f,{type:"reply",id:m.id,result,ok,error:"Unavailable in this offline document"});
});
document.querySelector("#focus").onclick=e=>e.currentTarget.setAttribute("aria-pressed",String(document.body.classList.toggle("focus")));
document.querySelector("#reset").onclick=()=>{for(const k of Object.keys(shared)){delete shared[k];sync(k)}};
// Shared code sits once in inert <script type="text/plain">; a replacer function keeps "$&" in it literal.
const code=n=>{const s=document.getElementById("prism-code-"+n);return s?s.textContent:""};
for(const f of frames){f.srcdoc=slot?f.dataset.source.replace(slot,(_,n)=>code(n)):f.dataset.source;delete f.dataset.source;}
`;

const IMAGE = /\.(png|jpe?g|gif|webp|svg|bmp|avif|heic|tiff?)$/i;
type Ctx = {
	omitted: LiveOmitted;
	blockAt: Map<number, LivePart & { id: string }>;
	tableAt: Map<number, ReturnType<typeof scanTables>[number]>;
	data: Record<string, unknown>;
};

/** Prose of one line. Images and embeds leave a visible note and are counted. */
function inline(text: string, ctx: Ctx) {
	// Use indexed object replacements so plainCell can still strip emphasis
	// spanning an embed. Reserve literal object characters in the text as well.
	const objects: string[] = [];
	const marked = text.replace(/\uFFFC|!\[\[([^\]]+)\]\]|!\[([^\]]*)\]\([^)]*\)/g, (match, target?: string, alt?: string) => {
		let label: string;
		if (target !== undefined) {
			const path = target.split("|")[0].replace(/#.*$/, "").trim();
			const name = path.split("/").pop() || path;
			const image = IMAGE.test(path);
			if (image) ctx.omitted.images++;
			else ctx.omitted.embeds++;
			label = (image ? "Image left out: " : "Embed left out: ") + name;
		} else if (alt !== undefined) {
			ctx.omitted.images++;
			label = "Image left out" + (alt.trim() ? ": " + alt.trim() : "");
		} else {
			return "\uFFFC" + (objects.push(match) - 1) + "\uFFFC";
		}
		return "\uFFFC" + (objects.push('<span class="omitted">' + escapeHtml(label) + "</span>") - 1) + "\uFFFC";
	});
	return escapeHtml(plainCell(marked)).replace(/\uFFFC(\d+)\uFFFC/g, (_, i: string) => objects[Number(i)]);
}

/** HTML of note lines. `nested` lines come from a quote or callout and have no views or tables of their own. */
function renderLines(lines: string[], ctx: Ctx, nested: boolean): string[] {
	const content: string[] = [];
	let para: string[] = [];
	let list = null as { tag: string; items: string[] } | null;
	const flush = () => {
		if (para.length) content.push("<p>" + para.join("<br>") + "</p>");
		if (list) content.push("<" + list.tag + ">" + list.items.join("") + "</" + list.tag + ">");
		para = [];
		list = null;
	};
	for (let i = 0; i < lines.length; i++) {
		const block = nested ? undefined : ctx.blockAt.get(i + 1);
		const table = nested ? undefined : ctx.tableAt.get(i + 1);
		const line = lines[i].trim();
		if (block) {
			flush();
			if (block.html) {
				ctx.data[block.id] = block.tables ?? [];
				content.push(
					"<section><h3>" +
						escapeHtml(block.title) +
						'</h3><iframe sandbox="allow-scripts" referrerpolicy="no-referrer" title="' +
						escapeHtml(block.title) +
						'" data-id="' +
						block.id +
						'" data-source="' +
						escapeHtml(block.html) +
						'"></iframe><small role="status"></small></section>'
				);
			} else content.push("<small>Visualization omitted · requires Obsidian or an unsupported source.</small>");
			i = block.end - 1;
			continue;
		}
		const code = line.startsWith(">") ? null : codeAt(lines, i);
		if (code) {
			flush();
			if (/^viz\b/i.test(code.info)) {
				// Views are only found outside quotes and callouts, as in Obsidian's block menu and Studio.
				ctx.omitted.views++;
				content.push("<small>Visualization omitted · requires Obsidian.</small>");
			} else {
				// The author's own code, shown as text.
				const lang = /^[\w+-]+/.exec(code.info)?.[0];
				const body = lines.slice(i + 1, code.closed ? code.last : code.last + 1).map((l) => l.slice(Math.min(code.indent, /^\s*/.exec(l)?.[0].length ?? 0)));
				content.push("<pre><code" + (lang ? ' class="language-' + escapeHtml(lang) + '"' : "") + ">" + escapeHtml(body.join("\n")) + "</code></pre>");
			}
			i = code.last;
			continue;
		}
		if (line.startsWith("$$")) {
			flush();
			let end = i;
			if (line.length < 4 || !line.endsWith("$$")) {
				end = i + 1;
				while (end < lines.length && !lines[end].trim().endsWith("$$")) end++;
			}
			ctx.omitted.formulas++;
			content.push('<p class="omitted">Formula left out</p>');
			i = end;
			continue;
		}
		if (!line || /^<!--/.test(line) || /^\^[\w-]+$/.test(line)) {
			flush();
			continue;
		}
		if (table) {
			flush();
			const row = (cells: string[], tag: string) => "<tr>" + cells.map((s) => "<" + tag + ">" + escapeHtml(s) + "</" + tag + ">").join("") + "</tr>";
			content.push(
				"<details><summary>Data · " +
					table.rows.length +
					" rows</summary><table>" +
					row(table.header, "th") +
					table.rows.map((c) => row(c, "td")).join("") +
					"</table></details>"
			);
			i = table.lines.end - 1;
			continue;
		}
		if (line.startsWith(">")) {
			flush();
			let end = i;
			while (end < lines.length && lines[end].trim().startsWith(">")) end++;
			const inner = lines.slice(i, end).map((l) => l.trim().replace(/^>\s?/, ""));
			const callout = /^\[!([\w-]+)\][+-]?\s*(.*)$/.exec(inner[0].trim());
			const kind = callout?.[1] ?? "";
			const title = callout?.[2].trim() ? inline(callout[2].trim(), ctx) : escapeHtml(kind.charAt(0).toUpperCase() + kind.slice(1));
			content.push(
				(callout ? '<blockquote data-callout="' + escapeHtml(kind.toLowerCase()) + '"><p><strong>' + title + "</strong></p>" : "<blockquote>") +
					renderLines(callout ? inner.slice(1) : inner, ctx, true).join("") +
					"</blockquote>"
			);
			i = end - 1;
			continue;
		}
		if (/^([-*_])(\s*\1){2,}$/.test(line)) {
			flush();
			content.push("<hr>");
			continue;
		}
		const h = /^(#{1,6})\s+(.+)/.exec(line);
		if (h) {
			flush();
			const tag = "h" + Math.min(h[1].length, 3);
			content.push("<" + tag + ">" + inline(h[2], ctx) + "</" + tag + ">");
			continue;
		}
		const item = /^(?:([-*+])|\d+[.)])\s+(.*)$/.exec(line);
		if (item) {
			const tag = item[1] ? "ul" : "ol";
			if (para.length || list?.tag !== tag) flush();
			const task = /^\[([ xX])\]\s+(.*)$/.exec(item[2]);
			const li = task
				? '<li><label><input type="checkbox" disabled' + (task[1] === " " ? "" : " checked") + ">" + inline(task[2], ctx) + "</label></li>"
				: "<li>" + inline(item[2], ctx) + "</li>";
			if (list) list.items.push(li);
			else list = { tag, items: [li] };
			continue;
		}
		if (list) flush();
		para.push(inline(line, ctx));
	}
	flush();
	return content;
}

/** What the file leaves out, in plain words: "2 images and 1 formula are left out." */
export function omittedText(o: LiveOmitted) {
	const counts: [number, string, string][] = [
		[o.images, "image", "images"],
		[o.embeds, "embedded file", "embedded files"],
		[o.formulas, "formula", "formulas"],
		[o.views, "view inside a quote or callout", "views inside quotes or callouts"],
	];
	const parts = counts.filter(([n]) => n > 0).map(([n, one, many]) => n + " " + (n === 1 ? one : many));
	if (!parts.length) return "";
	const total = o.images + o.embeds + o.formulas + o.views;
	const list = parts.length > 1 ? parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1] : parts[0];
	return list + (total === 1 ? " is" : " are") + " left out.";
}

export function buildLive(title: string, markdown: string, parts: LivePart[], dark: boolean, options: LiveOptions = {}) {
	const { theme, shared } = options;
	const ctx: Ctx = {
		omitted: { images: 0, embeds: 0, formulas: 0, views: 0 },
		blockAt: new Map(parts.map((part, i) => [part.start, { ...part, id: String(i) }])),
		tableAt: new Map(scanTables(markdown).map((t) => [t.lines.start, t])),
		data: {},
	};
	const content = renderLines(markdown.split("\n"), ctx, false);
	const nonce = shared?.nonce.replace(/\W/g, "") ?? "";
	// type="text/plain" is never run, so the CSP and the sandbox stay as they are.
	const store = Object.entries(nonce ? shared?.code ?? {} : {})
		.filter(([name]) => /^[a-z0-9-]+$/.test(name))
		.map(([name, code]) => `<script type="text/plain" id="prism-code-${name}">${escapeScript(code)}</script>`)
		.join("\n");
	const slot = nonce ? `/__prism_${nonce}_([a-z0-9-]+)__/g` : "null";
	const credit = options.credit ?? true;
	const footer = credit ? `<footer><a href="${PRISM_PAGE}" target="_blank" rel="noopener noreferrer">Made with Prism for Obsidian</a></footer>` : "";
	const lang = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(options.lang ?? "") ? options.lang : "en";
	const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src about: 'self'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(title)}</title><style>${theme ? themeToCss(theme) : ""}${css}</style><body class="${dark ? "dark" : ""}">
<header><strong>${credit ? "Prism · Live document" : "Live document"}</strong><button id="focus" aria-pressed="false">Focus</button><button id="reset">Reset filters</button></header>
<main>${content.join("\n")}</main>${footer}${store}<script>const tables=${scriptJson(ctx.data)},slot=${slot};${reader}</script></body></html>`;
	return { html, omitted: ctx.omitted };
}

export function renderLive(title: string, markdown: string, parts: LivePart[], dark: boolean, theme?: ThemeSnapshot) {
	return buildLive(title, markdown, parts, dark, { theme }).html;
}
