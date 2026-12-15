import { themeToCss, type ThemeSnapshot } from "./protocol";
import { escapeHtml, scriptJson } from "./util";
import { scanTables } from "./noteEdit";
import { lookupTable, plainCell } from "./noteInfo";
import { tableRef } from "./studioSource";

// Remove metadata and private comments while keeping fence positions intact within the result.
export function publicText(markdown: string) {
	const body = markdown.replace(/^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/, "");
	return body.replace(/<!--[\s\S]*?(?:-->|$)|%%[\s\S]*?(?:%%|$)/g, (s) => (/^<!--\s*prism:.*-->$/i.test(s) ? s : ""));
}
export function localSpec(input: Record<string, unknown>, tables: ReturnType<typeof scanTables>) {
	const { folder, tag, source, ...spec } = input;
	if (spec.geo || spec.type === "map") return null;
	if (spec.data || Array.isArray(spec.rows)) return { spec, tables: [] };
	if (Array.isArray(source)) return { spec: { ...spec, rows: source }, tables: [] };
	const ref = tableRef(source);
	if (ref === null) return null;
	const table = lookupTable(tables, ref);
	if (!table) return null;
	return { spec: { ...spec, source: "#0" }, tables: [{ header: table.header, rows: table.rows, index: 0, lines: table.lines }] };
}

export type LivePart = { start: number; end: number; title: string; html?: string; tables?: unknown[] };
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
`;
// The offline host only answers data already included in this file. No Obsidian APIs.
const reader = `
const shared=Object.create(null), frames=Array.from(document.querySelectorAll("iframe"));
const send=(f,m)=>f.contentWindow.postMessage({...m,__prism:1,token:f.dataset.id},"*");
function sync(key){for(const f of frames)send(f,{type:"shared",shared,key});}
window.addEventListener("message",e=>{
 const m=e.data, f=frames.find(n=>n.contentWindow===e.source);
 if(!f||!m||m.__prism!==1||m.token!==f.dataset.id)return;
 if((m.type==="height"||m.type==="ready")&&m.height>0)f.style.height=Math.min(8000,Math.ceil(m.height)+3)+"px";
 if(m.type==="ready"){f.dataset.ready="true";if(Object.keys(shared).length)send(f,{type:"shared",shared});}
 if(m.type==="error")f.nextElementSibling.textContent=String(m.error.message).slice(0,250);
 if(m.type!=="request")return;
 let result,ok=true;
 switch(m.method){
  case "note":result={tables:tables[f.dataset.id],links:[],tasks:[],headings:[]};break;
  case "sharedSet":shared[m.key]=m.value;sync(m.key);break;
  case "sharedDelete":delete shared[m.key];sync(m.key);break;
  case "stateSet":case "stateDelete":break;
  default:ok=false;
 }
 send(f,{type:"reply",id:m.id,result,ok,error:"Unavailable in this offline document"});
});
document.querySelector("#focus").onclick=e=>e.currentTarget.setAttribute("aria-pressed",String(document.body.classList.toggle("focus")));
document.querySelector("#reset").onclick=()=>{for(const k of Object.keys(shared)){delete shared[k];sync(k)}};
for(const f of frames){f.srcdoc=f.dataset.source;delete f.dataset.source;}
`;
export function renderLive(title: string, markdown: string, parts: LivePart[], dark: boolean, theme?: ThemeSnapshot) {
	const escape = escapeHtml;
	const lines = markdown.split("\n");
	const tables = scanTables(markdown);
	const content: string[] = [];
	const data: Record<string, unknown> = {};
	const blockAt = new Map(parts.map((part, i) => [part.start, { ...part, id: String(i) }]));
	const tableAt = new Map(tables.map((t) => [t.lines.start, t]));
	let fence = "";
	for (let n = 1; n <= lines.length; n++) {
		const block = blockAt.get(n);
		const table = tableAt.get(n);
		const line = lines[n - 1].trim();
		if (block) {
			if (block.html) {
				data[block.id] = block.tables ?? [];
				content.push(
					"<section><h3>" +
						escape(block.title) +
						'</h3><iframe sandbox="allow-scripts" referrerpolicy="no-referrer" title="' +
						escape(block.title) +
						'" data-id="' +
						block.id +
						'" data-source="' +
						escape(block.html) +
						'"></iframe><small role="status"></small></section>'
				);
			} else content.push("<small>Visualization omitted · requires Obsidian or an unsupported source.</small>");
			n = block.end;
			continue;
		}
		const delimiter = /^(`{3,}|~{3,})/.exec(line)?.[1];
		if (delimiter) {
			if (!fence) fence = delimiter;
			else if (line.startsWith(fence)) fence = "";
			continue;
		}
		if (fence || /^<!--/.test(line) || !line || /^\^[\w-]+$/.test(line)) continue;
		if (table) {
			const row = (cells: string[], tag: string) =>
				"<tr>" + cells.map((s) => "<" + tag + ">" + escape(s) + "</" + tag + ">").join("") + "</tr>";
			content.push(
				"<details><summary>Data · " +
					table.rows.length +
					" rows</summary><table>" +
					row(table.header, "th") +
					table.rows.map((c) => row(c, "td")).join("") +
					"</table></details>"
			);
			n = table.lines.end;
			continue;
		}
		const h = /^(#{1,6})\s+(.+)/.exec(line);
		const list = /^[-*+]\s+/.test(line);
		const tag = h ? "h" + Math.min(h[1].length, 3) : list ? "li" : "p";
		content.push("<" + tag + ">" + escape(plainCell(h ? h[2] : line.replace(/^[-*+]\s+/, ""))) + "</" + tag + ">");
	}
	return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-src about: 'self'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'">
<title>${escape(title)}</title><style>${theme ? themeToCss(theme) : ""}${css}</style><body class="${dark ? "dark" : ""}">
<header><strong>Prism · Live document</strong><button id="focus" aria-pressed="false">Focus</button><button id="reset">Reset filters</button></header>
<main>${content.join("\n")}</main><script>const tables=${scriptJson(data)};${reader}</script></body></html>`;
}
