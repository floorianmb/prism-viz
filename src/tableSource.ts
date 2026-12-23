// Which Markdown table a declarative chart or table reads: `source: ^id` in its
// own note, `source: "[[Budget#^id]]"` in another one, and `layout: rows` for a
// table whose rows are the series. Pure; shared by the runtime (iframe), the
// host, the linter, Studio, live documents and the Charts converter.

import type { NoteTable } from "./protocol";
import { columnKeys, typedRows } from "./typedRows";
import { toText } from "./util";

type Row = Record<string, unknown>;
export type Rows = Row[] & { columns?: string[] };
type Grid = Pick<NoteTable, "header" | "rows">;

export interface TableRef {
	/** Link name of another note; missing for a table of the block's own note. */
	note?: string;
	/** Block id ("^id"), heading or index, see lookupTable. */
	ref: string | number;
}

/** What a spec reads. The runtime reads `rows ?? source`, so `rows: ^id` names a table too. */
export function specSource(spec: { rows?: unknown; source?: unknown }): unknown {
	const src = spec.rows ?? spec.source;
	// `source: [[Budget]]` without quotes is a list in a list for YAML.
	if (Array.isArray(src) && src.length === 1 && Array.isArray(src[0]) && src[0].length === 1 && typeof src[0][0] === "string") return `[[${src[0][0]}]]`;
	return src;
}

const LINK = /^\[\[([^\][|#]*)(?:#([^\][|]*))?(?:\|[^\][]*)?\]\]\s*(.*)$/;

/** The Markdown table a source names, or null when it is something else (notes, tasks, a data file, rows). */
export function tableRef(src: unknown): TableRef | null {
	if (typeof src !== "string") return null;
	const value = src.trim();
	const link = LINK.exec(value);
	if (link) {
		const note = link[1].trim();
		// Behind the link: `[[Budget]]^id`. Inside it, as Obsidian copies it: `[[Budget#^id]]`, `[[Budget#Costs]]`.
		const own = link[3] ? (tableRef(link[3])?.ref ?? link[3]) : link[2]?.split("#").pop()?.trim();
		return { ...(note ? { note } : {}), ref: own || own === 0 ? own : 0 };
	}
	if (/^#\d+$/.test(value)) return { ref: Number(value.slice(1)) };
	if (/^table:/i.test(value)) return { ref: value.slice(6).trim() };
	return value.startsWith("^") ? { ref: value } : null;
}

export const isTurned = (spec: { layout?: unknown }) => spec.layout === "rows";

/** Rows become columns: the first cell of each row names it, the header cells after the first are the labels. */
export function turnTable<T extends Grid>(table: T): T {
	const { header, rows } = table;
	return {
		...table,
		header: [header[0] ?? "", ...rows.map((r) => r[0] ?? "")],
		rows: header.slice(1).map((name, i) => [name, ...rows.map((r) => r[i + 1] ?? "")]),
	};
}

/** Typed rows of a Markdown table. It is turned before typing: a column of numbers and dates may hold clean rows. */
export function tableRows(table: Grid, turned = false): Row[] & { columns: string[] } {
	const { header, rows } = turned ? turnTable(table) : table;
	return typedRows([header, ...rows], {}, true) as Row[] & { columns: string[] };
}

/** turnTable for rows that already have types (data files, inline rows, notes). */
export function turnRows(rows: Row[], columns: string[]): Row[] & { columns: string[] } {
	const [first = "", ...rest] = columns;
	const names = columnKeys([first, ...rows.map((r) => toText(r[first]))]);
	const out = rest.map((c) => Object.fromEntries(names.map((name, i) => [name, i ? (rows[i - 1][c] ?? null) : c])));
	return Object.assign(out, { columns: names });
}

/** Column names the spec can use for a table. */
export function tableColumns(table: Grid, turned = false): string[] {
	return columnKeys((turned ? turnTable(table) : table).header);
}

/** The end of every "no such table" message. */
export function knownTables(tables: Pick<NoteTable, "index" | "id" | "heading" | "lines">[]): string {
	if (!tables.length) return "The note has no Markdown tables.";
	return "Tables: " + tables.map((t) => `#${t.index}${t.id ? ` ^${t.id}` : ""}${t.heading ? ` under "${t.heading}"` : ""} (line ${t.lines.start})`).join(", ");
}

/** Extra sentence for YAML errors: an unquoted link followed by text is not valid YAML. */
export function linkHint(source: string): string {
	return /^\s*(source|rows)\s*:\s*\[\[/m.test(source) ? ' Put quotes around the note link: source: "[[Note#^id]]"' : "";
}
