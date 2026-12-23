import { maxBytes } from "./model";
import { isTurned, tableRows } from "../tableSource";
import type { localSpec } from "../liveDocument";

export type NoteView = { kind: "chart" | "table"; spec: Record<string, unknown> };
export type NotePack = { format: "prism-note/1"; title: string; views: NoteView[] };

export function snapshotView(data: NonNullable<ReturnType<typeof localSpec>>, chart: boolean, title?: string): NoteView {
	const spec: Record<string, unknown> = { ...data.spec };
	if (!spec.title && title) spec.title = title;
	const table = data.tables[0];
	if (table) {
		spec.rows = tableRows(table, isTurned(spec));
		delete spec.source;
		delete spec.layout;
	}
	return { kind: chart ? "chart" : "table", spec };
}
function object(v: unknown): v is Record<string, unknown> {
	return typeof v === "object" && !!v && !Array.isArray(v);
}
export function readNote(json: string): NotePack {
	if (new TextEncoder().encode(json).length > maxBytes) throw new Error("Maximum package size is 512 KB.");
	const data: unknown = JSON.parse(json, (key: string, value: unknown) => {
		if (key === "__proto__" || key === "prototype" || key === "constructor") throw new Error("Reserved property name.");
		return value;
	});
	if (
		!object(data) ||
		data.format !== "prism-note/1" ||
		typeof data.title !== "string" ||
		!Array.isArray(data.views) ||
		!data.views.length ||
		data.views.length > 12
	)
		throw new Error("Expected a note package with a title and 1 to 12 views.");
	if (data.title.length > 120) throw new Error("Use a title of up to 120 characters.");
	const views = (data.views as unknown[]).map((v): NoteView => {
		if (!object(v) || (v.kind !== "chart" && v.kind !== "table") || !object(v.spec)) throw new Error("Expected a chart or table.");
		const spec = v.spec;
		if (
			"source" in spec ||
			"geo" in spec ||
			spec.type === "map" ||
			!(
				(Array.isArray(spec.rows) && spec.rows.every(object)) ||
				(v.kind === "chart" && object(spec.data) && Array.isArray(spec.data.datasets))
			)
		)
			throw new Error("Community notes require inline rows or chart datasets.");
		return { kind: v.kind, spec };
	});
	return { format: "prism-note/1", title: data.title, views };
}
// Construct fences ourselves. User strings only appear inside JSON and cannot supply Prism options.
export function noteMarkdown(data: NotePack) {
	return (
		data.views
			.map(
				(v) => "```viz " + v.kind + "\n" + JSON.stringify(v.spec, null, 2).replace(/</g, "\\u003c").replace(/`/g, "\\u0060") + "\n```"
			)
			.join("\n\n") + "\n"
	);
}
const reading = [
	{ Genre: "Fiction", Book: "Dune", Pages: 412 },
	{ Genre: "Science", Book: "Cosmos", Pages: 365 },
	{ Genre: "Fiction", Book: "Emma", Pages: 474 },
	{ Genre: "Poetry", Book: "Ariel", Pages: 112 },
];
export const communityNotes: NotePack[] = [
	{
		format: "prism-note/1",
		title: "Reading explorer",
		views: [
			{
				kind: "chart",
				spec: { title: "Select a genre", type: "doughnut", x: "Genre", aggregate: "count", select: "genre", rows: reading },
			},
			{ kind: "table", spec: { title: "Books", rows: reading, filter: { Genre: "$shared.genre" }, search: true } },
		],
	},
	{
		format: "prism-note/1",
		title: "Weekly focus",
		views: [
			{
				kind: "chart",
				spec: {
					title: "Minutes of focused work",
					type: "bar",
					x: "Day",
					y: "Minutes",
					movingAverage: 3,
					goal: 60,
					rows: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((Day, i) => ({ Day, Minutes: [35, 50, 45, 75, 60, 30, 40][i] })),
				},
			},
		],
	},
];
