import { guardHtml } from "../loopGuard";
export const templates = {
	tasks: ["Open tasks", "list-checks", "Pick up an unfinished task in its note.", "Vault"],
	recent: ["Recent notes", "history", "Return to your last edited notes.", "Vault"],
	activity: ["Vault activity", "chart-no-axes-column", "See when notes were last edited over 12 weeks.", "Vault"],
	pins: ["Shortcuts", "bookmark", "Keep favorite notes within reach.", "Vault"],
	capture: ["Quick capture", "pen-line", "Turn an idea into a Markdown note.", "Vault"],
	daily: ["Daily notebook", "calendar-days", "Open or create a dated note.", "Vault"],
	timer: ["Focus timer", "timer", "Start, pause and resume a focus session.", "Focus"],
	counter: ["Water break", "glass-water", "Track progress towards a personal goal.", "Focus"],
	habit: ["Daily reading", "book-open", "Mark the days you kept your habit.", "Focus"],
	scratch: ["Scratchpad", "notebook-pen", "Jot down a private thought.", "Focus"],
	quote: ["Reminder", "quote", "Keep a favorite line in sight.", "Focus"],
	clock: ["Local time", "clock", "A live clock with today's date.", "Focus"],
	chart: ["Weekly progress", "chart-line", "Plot values or a numeric note property.", "Data"],
	linked: ["Note view", "panels-top-left", "Show a live chart or table from a note.", "Data"],
	custom: ["Custom widget", "braces", "An interactive HTML widget from you or an agent.", "Data"],
} as const;
export type Kind = keyof typeof templates;
export const colors = ["Auto", "Iris", "Jade", "Amber", "Rose", "Sky"];
export const palettes = ["Indigo", "Evergreen", "Apricot", "Obsidian"];
export type Widget = {
	kind: Kind;
	title: string;
	span: number;
	color: string;
	note?: string;
	block?: number;
	anchor?: string;
	text?: string;
	target?: number;
	folder?: string;
	property?: string;
	html?: string;
	height?: number;
};
export type Tile = Widget & { id: string };
export type Board = { title: string; palette: string; cover?: string; tiles: Tile[] };
export type Memory = { count?: number; days?: string[]; draft?: string; until?: number; remaining?: number };
export type Pack = { format: "prism-home/1"; title: string; palette: string; widgets: Widget[] };
export const maxBytes = 512 * 1024;
export const hasFolder = (kind: Kind) => ["recent", "tasks", "activity", "daily", "capture", "chart"].includes(kind);
export function preset(kind: Kind): Widget {
	const w: Widget = { kind, title: templates[kind][0], span: kind === "activity" ? 2 : 1, color: "Auto" };
	switch (kind) {
		case "linked":
			w.block = 1;
			w.span = 2;
			break;
		case "habit":
			w.color = "Jade";
			break;
		case "timer":
			w.target = 25;
			break;
		case "counter":
			w.target = 8;
			w.color = "Sky";
			break;
		case "quote":
			w.text = "What would make today a good day?";
			break;
		case "chart":
			w.text = "Mon, 4\nTue, 7\nWed, 5\nThu, 9\nFri, 12";
			break;
		case "custom":
			w.height = 160;
			w.html =
				'<style>body{display:grid;place-items:center;gap:12px}output{font-size:38px}</style><output>⚄</output><button>Roll dice</button><script>document.querySelector("button").onclick=()=>document.querySelector("output").textContent=String.fromCodePoint(9856+Math.floor(Math.random()*6))</script>';
			break;
	}
	return w;
}
export function tile(w: Widget): Tile {
	return { ...w, id: crypto.randomUUID() };
}
export function startBoard(): Board {
	return {
		title: "My day",
		palette: "Indigo",
		tiles: (["tasks", "timer", "habit", "activity", "recent"] as Kind[]).map((k) => tile(preset(k))),
	};
}
export function localDay(d: Date): string {
	return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}
export function reorder<T>(items: T[], from: number, to: number): T[] {
	const next = items.slice();
	if (from >= 0 && from < items.length && to >= 0 && to < items.length) next.splice(to, 0, ...next.splice(from, 1));
	return next;
}
function string(value: unknown, limit: number): string {
	if (typeof value !== "string" || value.length > limit) throw new Error("Missing or oversized text field.");
	return value;
}
function int(value: unknown, max: number): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > max)
		throw new Error("Expected a whole number between 1 and " + max + ".");
	return value;
}
function record(v: unknown): v is Record<string, unknown> {
	return !!v && typeof v === "object" && !Array.isArray(v);
}
// Whitelist configuration fields on both import and export. Never serialize state or local ids.
export function cleanWidget(v: unknown): Widget {
	if (!record(v) || typeof v.kind !== "string" || !Object.prototype.hasOwnProperty.call(templates, v.kind))
		throw new Error("Unknown widget kind.");
	const w = preset(v.kind as Kind);
	w.title = string(v.title ?? w.title, 80);
	w.span = int(v.span ?? w.span, 3);
	if (typeof v.color === "string" && colors.includes(v.color)) w.color = v.color;
	if (hasFolder(w.kind) && v.folder) {
		w.folder = string(v.folder, 240).replace(/^\/+|\/+$/g, "");
		if (w.folder.split("/").some((part) => part.startsWith(".") || /[\\:*?"<>|]/.test(part)))
			throw new Error("Use a folder inside the vault.");
	}
	if (w.kind === "counter" || w.kind === "timer") w.target = int(v.target ?? w.target, w.kind === "timer" ? 180 : 100000);
	if (w.kind === "chart" || w.kind === "pins" || w.kind === "quote") w.text = string(v.text ?? w.text ?? "", 8000);
	if (w.kind === "chart" && v.property) w.property = string(v.property, 80);
	if (w.kind === "linked") {
		w.block = int(v.block ?? 1, 10000);
		if (v.note) w.note = string(v.note, 1024);
		if (v.anchor) w.anchor = string(v.anchor, 80);
	}
	if (w.kind === "custom") {
		w.html = string(v.html, 120000);
		w.height = int(v.height ?? 160, 900);
	}
	return w;
}
export function pack(title: string, widgets: unknown[], palette = "Indigo"): Pack {
	if (!widgets.length || widgets.length > 36) throw new Error("Choose between 1 and 36 widgets.");
	return {
		format: "prism-home/1",
		title: string(title, 80),
		palette: palettes.includes(palette) ? palette : "Indigo",
		widgets: widgets.map(cleanWidget),
	};
}
export function readPack(json: string): Pack {
	if (new TextEncoder().encode(json).length > maxBytes) throw new Error("Maximum package size is 512 KB.");
	const data: unknown = JSON.parse(json);
	if (!record(data) || data.format !== "prism-home/1" || !Array.isArray(data.widgets))
		throw new Error("Choose a prism-home/1 package.");
	return pack(string(data.title, 80), data.widgets, String(data.palette));
}
export function agentBrief(idea: string, widget = preset("custom")): string {
	return [
		"Create a Prism Home package for Obsidian. Request: " + idea,
		"Write a .prism.json file and tell me where to import it in Home → Widgets. Use the example schema below.",
		"Use kind custom for new interactions. html is a self-contained HTML fragment with inline CSS/JS. No host API, vault, storage, external assets, network, navigation or imports. State resets on reload. Use system fonts, currentColor, var(--accent), light/dark mode and keyboard accessible controls. Fit 240px and wider. Use height in px up to 900. span 1–3. One package ≤512 KB, 1–36 widgets.",
		"Built-in kinds: " +
			Object.keys(templates).join(", ") +
			". Optional folder for vault widgets, target for timer (minutes) or counter, text for quote, pins (one path per line) and chart (label, value per line), property for numeric frontmatter charts. Linked widgets use note (vault Markdown path), block (1-based viz order), optional anchor (viz id). Colors: " +
			colors.join(", ") +
			".",
		JSON.stringify(pack(widget.title, [widget]), null, 2),
	].join("\n");
}
export function customDoc(html: string, dark: boolean, accent: string): string {
	return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'"><style>:root{color-scheme:${dark ? "dark" : "light"};--accent:${/^#[a-f0-9]{6}$/i.test(accent) ? accent : "#8175de"}}body{margin:0;color:CanvasText;font:14px system-ui}button{background:var(--accent);border:0;border-radius:8px;padding:8px 14px;color:white;cursor:pointer}</style><script>{let count=0,start=0;window.__prismLoop=()=>{if(!count++){start=performance.now();setTimeout(()=>{count=0},0)}if(count%10000===0&&performance.now()-start>1400)throw Error("Widget loop stopped")}}</script>${guardHtml(html)}`;
}
