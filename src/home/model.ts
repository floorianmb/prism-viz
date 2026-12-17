import { validDay } from "./planner";
export { localDay } from "./planner";
import { cleanControls, designBrief, type Controls } from "./theme";
export { customDoc } from "./theme";
export const additions = {
	spotify: ["Now playing", "music-2", "Control Spotify on this Mac. Album covers load from Spotify.", "Focus"],
	calendar: ["Month calendar", "calendar-days", "Open dated notes or start a new one on a selected day.", "Vault"],
	agenda: ["Agenda", "calendar-check", "See overdue and upcoming tasks with a 📅 date or [due:: YYYY-MM-DD].", "Vault"],
	countdown: ["Countdown", "hourglass", "Count the days until a deadline or event.", "Focus"],
	writing: ["Writing goal", "pen-tool", "Count words in today’s note or a chosen draft.", "Vault"],
	book: ["Currently reading", "book-marked", "Track your page and see how much is left.", "Focus"],
	memory: ["On this day", "history", "Revisit daily notes from past years, last month and last week.", "Vault"],
	spotlight: ["Note spotlight", "shuffle", "Preview a pinned note or rediscover a random one.", "Vault"],
	audio: ["Music player", "headphones", "Play audio files from a folder in this vault.", "Vault"],
} as const;
export const templates = {
	...additions,
	tasks: ["Open tasks", "list-checks", "Pick up an unfinished task in its note.", "Vault"],
	recent: ["Recent notes", "history", "Return to your last edited notes.", "Vault"],
	activity: ["Vault activity", "chart-no-axes-column", "See when notes were last edited over 12 weeks.", "Vault"],
	pins: ["Shortcuts", "bookmark", "Keep favorite notes within reach.", "Vault"],
	capture: ["Quick capture", "pen-line", "Turn an idea into a Markdown note.", "Vault"],
	daily: ["Daily notebook", "calendar-days", "Open or create a dated note.", "Vault"],
	timer: ["Focus timer", "timer", "Start, pause and resume a focus session.", "Focus"],
	counter: ["Water break", "glass-water", "Count towards a goal. Starts over each day unless you turn that off.", "Focus"],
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
	date?: string;
	showArtwork?: boolean;
	/** Counter only: false keeps counting across days. Missing means it starts over at midnight. */
	daily?: boolean;
	block?: number;
	anchor?: string;
	text?: string;
	target?: number;
	folder?: string;
	property?: string;
	html?: string;
	controls?: Controls;
	height?: number;
};
export type Tile = Widget & { id: string };
export type Board = { title: string; palette: string; cover?: string; tiles: Tile[] };
export type Memory = { count?: number; day?: string; days?: string[]; draft?: string; until?: number; remaining?: number };
export type Pack = { format: "prism-home/1"; title: string; palette: string; widgets: Widget[] };
export const maxBytes = 512 * 1024;
export function checkSize(bytes: number) {
	if (bytes > maxBytes) throw new Error("Maximum package size is 512 KB.");
}
/** Packages kept in the Community collection. Each can be up to maxBytes and lives in data.json. */
export const maxSaved = 24;
export function isKind(kind: unknown): kind is Kind {
	return typeof kind === "string" && Object.prototype.hasOwnProperty.call(templates, kind);
}
// A move to the same place or a dialog saved without changes is not an undo step.
export function sameBoard(a: Board, b: Board) {
	const keys = new Set([...Object.keys(a), ...Object.keys(b)] as (keyof Board)[]);
	keys.delete("tiles");
	return (
		[...keys].every((k) => a[k] === b[k]) && a.tiles.length === b.tiles.length && a.tiles.every((t, i) => t === b.tiles[i])
	);
}
export const hasFolder = (kind: Kind) =>
	[
		"recent",
		"tasks",
		"activity",
		"daily",
		"capture",
		"chart",
		"writing",
		"spotlight",
		"calendar",
		"memory",
		"agenda",
		"audio",
	].includes(kind);
export function preset(kind: Kind): Widget {
	const w: Widget = { kind, title: templates[kind][0], span: kind === "activity" ? 2 : 1, color: "Auto" };
	switch (kind) {
		case "countdown":
			w.date = String(new Date().getFullYear() + 1) + "-01-01";
			w.color = "Rose";
			break;
		case "writing":
			w.target = 500;
			w.color = "Jade";
			break;
		case "book":
			w.target = 300;
			w.color = "Amber";
			w.text = "";
			break;
		case "agenda":
			w.target = 7;
			w.color = "Sky";
			break;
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
			w.height = 144;
			w.controls = { caption: { label: "Button label", value: "Roll dice" } };
			w.html =
				'<div class="stack" style="align-items:center"><output class="kpi">⚄</output><button class="primary" data-prism-text="caption">Roll dice</button></div><script>document.querySelector("button").onclick=()=>document.querySelector("output").textContent=String.fromCodePoint(9856+Math.floor(Math.random()*6))</script>';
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
// Saved and synced Home data is the reader's own, but may come from another Prism version or a
// half-synced file. Keep every card that has an id and a kind (unknown kinds render as placeholders
// and keep their fields), and drop only what cannot be shown at all.
export function normalHome<T extends { home?: unknown; homeMemory?: unknown; homePacks?: unknown }>(s: T) {
	const v = s.home;
	const home: Board | undefined =
		record(v) && Array.isArray(v.tiles)
			? {
					...v,
					title: typeof v.title === "string" ? v.title : "My day",
					palette: palettes.includes(String(v.palette)) ? String(v.palette) : "Indigo",
					cover: typeof v.cover === "string" ? v.cover : undefined,
					tiles: v.tiles.filter((t): t is Tile => record(t) && typeof t.id === "string" && typeof t.kind === "string"),
				}
			: undefined;
	const packs = Array.isArray(s.homePacks)
		? s.homePacks.filter((p): p is Pack => record(p) && typeof p.title === "string" && Array.isArray(p.widgets))
		: undefined;
	return {
		...s,
		home,
		homeMemory: record(s.homeMemory) ? (s.homeMemory as Record<string, Memory>) : undefined,
		homePacks: packs,
	};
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
export function targetLimit(k: Kind) {
	return k === "timer" ? 180 : k === "agenda" ? 365 : 100000;
}
export function record(v: unknown): v is Record<string, unknown> {
	return !!v && typeof v === "object" && !Array.isArray(v);
}
// Whitelist configuration fields on both import and export. Never serialize state or local ids.
export function cleanWidget(v: unknown): Widget {
	if (!record(v) || !isKind(v.kind)) throw new Error("Unknown widget kind.");
	const w = preset(v.kind);
	w.title = string(v.title ?? w.title, 80);
	w.span = int(v.span ?? w.span, 3);
	if (typeof v.color === "string" && colors.includes(v.color)) w.color = v.color;
	if (hasFolder(w.kind) && v.folder) {
		w.folder = string(v.folder, 240).replace(/^\/+|\/+$/g, "");
		if (w.folder.split("/").some((part) => part.startsWith(".") || /[\\:*?"<>|]/.test(part)))
			throw new Error("Use a folder inside the vault.");
	}
	if (w.target) w.target = int(v.target ?? w.target, targetLimit(w.kind));
	if (w.kind === "book") w.text = string(v.text ?? "", 120);
	if (w.kind === "spotify" && v.showArtwork === false) w.showArtwork = false;
	if (w.kind === "counter" && v.daily === false) w.daily = false;
	if (w.kind === "countdown") {
		w.date = string(v.date ?? w.date, 10);
		if (!validDay(w.date)) throw new Error("Choose a valid date between 1000 and 9999.");
	}
	if ((w.kind === "writing" || w.kind === "spotlight") && v.note) w.note = string(v.note, 1024);
	if (w.kind === "chart" || w.kind === "pins" || w.kind === "quote") w.text = string(v.text ?? w.text ?? "", 8000);
	if (w.kind === "chart" && v.property) w.property = string(v.property, 80);
	if (w.kind === "linked") {
		w.block = int(v.block ?? 1, 10000);
		if (v.note) w.note = string(v.note, 1024);
		if (v.anchor) w.anchor = string(v.anchor, 80);
	}
	if (w.kind === "custom") {
		w.html = string(v.html, 120000);
		if (v.controls !== undefined) w.controls = cleanControls(v.controls);
		else delete w.controls;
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
	checkSize(new TextEncoder().encode(json).length);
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
		designBrief,
		"Built-in kinds: " +
			Object.keys(templates).join(", ") +
			". Optional folder for vault widgets, date (YYYY-MM-DD) for countdown, target for timer (minutes), agenda (days ahead, 1–365), writing (words), book (pages) or counter. A counter starts over each day; daily: false keeps counting. Use text for book title, note for writing or spotlight (optional Markdown path), text for quote, pins (one path per line) and chart (label, value per line), property for numeric frontmatter charts. Linked widgets use note (vault Markdown path), block (1-based viz order), optional anchor (viz id). Colors: " +
			colors.join(", ") +
			".",
		JSON.stringify(pack(widget.title, [widget]), null, 2),
	].join("\n");
}
