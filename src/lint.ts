// Offline check of the viz blocks in a note, for AI agents without a running
// Obsidian (scripts/prism-lint.mjs, `prism-render.mjs --lint`). Pure: no fs,
// no obsidian. It finds the same blocks as the render command and runs the
// static checks only: YAML errors, spec warnings, missing tables/columns and
// syntax errors in inline scripts. Nothing is executed.

import { parse as parseJs } from "acorn";
import { parseDocument, YAMLParseError } from "yaml";
import { isChartSpec, isTableSpec } from "./document";
import { scanTables } from "./noteEdit";
import { lookupTable } from "./noteInfo";
import { VizOptions, emptyOptions, fenceOptions, parseOptionString } from "./options";
import { compileExpression } from "./runtime/compute";
import { isLinksSource, isNotesSource, isTasksSource, linkRows, specWarnings, taskRows } from "./runtime/chartSpec";
import type { NoteTable } from "./protocol";
import { tableWarnings } from "./runtime/table";
import { isTurned, knownTables, linkHint, specSource, tableColumns, tableRef, turnRows } from "./tableSource";

export interface LintError {
	kind: "error" | "warning";
	/** 1-based note line. */
	line: number;
	message: string;
}

export interface LintBlock {
	/** `<note path>#<id or 0-based index>`, like the render command. */
	block: string;
	/** 1-based note lines of the fence (start, end). */
	lines: [number, number];
	status: "ok" | "warning" | "error";
	errors: LintError[];
}

export interface LintResult {
	status: "ok" | "warning" | "error";
	blocks: LintBlock[];
}

export interface LintFiles {
	/** Text of a vault file (path relative to the vault root) or null. */
	readText(path: string): string | null;
}

const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;

/** Column names of a CSV/TSV header line. */
function dataColumns(text: string, file: string): string[] {
	const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0];
	const sep = /\.tsv$/i.test(file) ? "\t" : first.split(";").length > first.split(",").length ? ";" : ",";
	return first.split(sep).map((c) => c.trim().replace(/^"(.*)"$/, "$1"));
}

const toRow = (columns: string[]): Record<string, unknown>[] => [Object.fromEntries(columns.map((c) => [c, null]))];

const JS_TYPES = /^\s*$|^\s*(text|application)\/(javascript|ecmascript)\s*$/i;
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;

/** Syntax errors in the inline classic scripts of an HTML block; `first` = note line of the first body line. */
function scriptErrors(source: string, first: number): LintError[] {
	const out: LintError[] = [];
	for (const m of source.matchAll(SCRIPT)) {
		const attrs = m[1];
		if (/\bsrc\s*=/i.test(attrs)) continue;
		const type = /\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+))/i.exec(attrs);
		const t = type ? type[1] ?? type[2] ?? type[3] : "";
		if (!JS_TYPES.test(t)) continue; // modules, JSON, templates
		const codeStart = (m.index ?? 0) + m[0].indexOf(">") + 1;
		const base = first + (source.slice(0, codeStart).match(/\n/g)?.length ?? 0);
		try {
			parseJs(m[2], { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
		} catch (err) {
			const e = err as { message: string; loc?: { line: number } };
			out.push({ kind: "error", line: base + (e.loc?.line ?? 1) - 1, message: `SyntaxError: ${e.message.replace(/\s*\(\d+:\d+\)$/, "")}` });
		}
	}
	return out;
}

/** Parses a spec body; returns the object or an error (same texts as parseSpec in main.ts). */
function parseSpecBody(source: string, kind: "chart" | "table", first: number): { spec: Record<string, unknown> } | { error: LintError } {
	let spec: unknown;
	try {
		const doc = parseDocument(source, { merge: true });
		if (doc.errors.length) throw doc.errors[0];
		spec = doc.toJS();
	} catch (err) {
		const line = first + (err instanceof YAMLParseError ? err.linePos?.[0].line ?? 1 : 1) - 1;
		const reason = (err instanceof Error ? err.message : String(err)).split("\n")[0];
		return { error: { kind: "error", line, message: `The ${kind} spec is not valid YAML/JSON: ${reason}${linkHint(source)}` } };
	}
	if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
		return {
			error: {
				kind: "error",
				line: first,
				message:
					kind === "chart"
						? "A ```viz chart block without HTML must contain a YAML/JSON object, e.g. type: bar, source: ^table-id, x: …, y: …"
						: "A ```viz table block must contain a YAML/JSON object, e.g. source: folder/data.csv, columns: [a, b], sort: -b",
			},
		};
	}
	return { spec: spec as Record<string, unknown> };
}

/** Text of a linked note: at the linked path from the vault root, else next to the note. */
function linkedText(link: string, notePath: string, files: LintFiles | undefined): string | null {
	const name = link.replace(/^\/+/, "").replace(/\.md$/i, "") + ".md";
	const folder = notePath.includes("/") ? notePath.slice(0, notePath.lastIndexOf("/") + 1) : "";
	return files?.readText(name) ?? files?.readText(folder + name) ?? null;
}

/** Columns of the spec's data, `null` when unknown (skip the column checks), or an error for a missing table. */
function sourceColumns(spec: Record<string, unknown>, tables: NoteTable[], files: LintFiles | undefined, notePath: string): { columns: string[] | null; error?: string } {
	if (spec.data) return { columns: null };
	const src = specSource(spec);
	const ref = tableRef(src);
	if (ref) {
		const text = ref.note && linkedText(ref.note, notePath, files);
		// Obsidian finds a linked note anywhere in the vault; without it only the obvious places can be checked.
		if (ref.note && !text) return { columns: null };
		const list = text ? scanTables(text) : tables;
		const hit = lookupTable(list, ref.ref);
		if (hit) return { columns: tableColumns(hit, isTurned(spec)) };
		const what = ref.note ? `source "[[${ref.note}]]": no table ${JSON.stringify(ref.ref)}.` : `prism.note().table(${JSON.stringify(ref.ref)}): no such table.`;
		return { columns: null, error: `${what} ${knownTables(list)}` };
	}
	if (Array.isArray(src)) {
		const columns = Object.keys((src[0] ?? {}) as object);
		return { columns: isTurned(spec) ? turnRows(src as Record<string, unknown>[], columns).columns : columns };
	}
	if (typeof src !== "string" || !src.trim() || isTurned(spec)) return { columns: null };
	const s = src.trim();
	if (isTasksSource(s)) return { columns: taskRows([]).columns };
	if (isLinksSource(s)) return { columns: linkRows([]).columns };
	if (isNotesSource(s)) return { columns: null };
	if (/\.(csv|tsv)$/i.test(s)) {
		const text = files?.readText(s.replace(/^\/+/, ""));
		if (text) return { columns: dataColumns(text, s) };
	}
	return { columns: null };
}

/** Checks all viz blocks of a note text. `notePath` only labels the block keys. */
export function lintNote(text: string, files?: LintFiles, notePath = ""): LintResult {
	const lines = text.split("\n");
	const tables = scanTables(text);
	const blocks: LintBlock[] = [];
	let open: { char: string; len: number; start: number; viz: boolean } | null = null;
	for (let i = 0; i < lines.length; i++) {
		const fence = FENCE.exec(lines[i]);
		if (!fence) continue;
		const char = fence[1][0];
		const len = fence[1].length;
		if (!open) {
			open = { char, len, start: i, viz: fenceOptions(lines[i]) !== null };
			continue;
		}
		if (char !== open.char || len < open.len || fence[2].trim() !== "") continue;
		if (open.viz) {
			const source = lines.slice(open.start + 1, i).join("\n");
			const options = parseOptionString(fenceOptions(lines[open.start]) ?? "", emptyOptions());
			const first = open.start + 2; // note line of the first body line
			const errors = lintBlock(source, options, first, open.start + 1, tables, files, notePath);
			blocks.push({
				block: `${notePath}#${options.id ?? blocks.length}`,
				lines: [open.start + 1, i + 1],
				status: errors.some((e) => e.kind === "error") ? "error" : errors.length ? "warning" : "ok",
				errors,
			});
		}
		open = null;
	}
	return { status: blocks.some((b) => b.status === "error") ? "error" : blocks.some((b) => b.status === "warning") ? "warning" : "ok", blocks };
}

function lintBlock(source: string, options: VizOptions, first: number, fenceLine: number, tables: NoteTable[], files: LintFiles | undefined, notePath: string): LintError[] {
	const errors: LintError[] = options.warnings.map((message) => ({ kind: "warning" as const, line: fenceLine, message }));
	if (options.web || options.monitor) return errors;
	const kind = isTableSpec(source, options) ? "table" : isChartSpec(source, options) ? "chart" : null;
	if (!kind) return [...errors, ...scriptErrors(source, first)];
	const parsed = parseSpecBody(source, kind, first);
	if ("error" in parsed) return [...errors, parsed.error];
	const spec = parsed.spec;
	const bodyLines = source.split("\n");
	// The line of the key or column a message names, else the first body line.
	const lineOf = (message: string) => {
		const name = /"([^"]+)"/.exec(message.replace(/^[^"]*\(\w+\) /, ""))?.[1];
		const escaped = name?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		// The key itself first: a title or value that mentions the word must not win.
		const keyAt = escaped ? bodyLines.findIndex((l) => new RegExp(`^\\s*["']?${escaped}["']?\\s*:`).test(l)) : -1;
		const at = keyAt >= 0 ? keyAt : escaped ? bodyLines.findIndex((l) => new RegExp(`(^|[^\\w])${escaped}([^\\w]|$)`).test(l)) : -1;
		return first + Math.max(at, 0);
	};
	const { columns: loaded, error } = sourceColumns(spec, tables, files, notePath);
	if (error) errors.push({ kind: "error", line: lineOf(spec.rows ? '"rows"' : '"source"'), message: error });
	const compute = spec.compute && typeof spec.compute === "object" ? (spec.compute as Record<string, unknown>) : {};
	for (const [name, expr] of Object.entries(compute)) {
		try {
			if (typeof expr === "string") compileExpression(expr);
		} catch (e) {
			errors.push({ kind: "error", line: lineOf(`"${name}"`), message: `compute "${name}": ${(e as Error).message}` });
		}
	}
	const columns = loaded && [...loaded, ...Object.keys(compute)];
	const messages = kind === "chart" ? specWarnings(spec, columns && toRow(columns)) : tableWarnings(spec, columns ?? []);
	for (const message of messages) errors.push({ kind: "warning", line: lineOf(message), message });
	return errors;
}
