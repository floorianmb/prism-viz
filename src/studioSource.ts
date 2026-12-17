export function tableRef(src: unknown): string | number | null {
	if (typeof src !== "string") return null;
	const value = src.trim();
	if (/^#\d+$/.test(value)) return Number(value.slice(1));
	if (/^table:/i.test(value)) return value.slice(6).trim();
	return value.startsWith("^") ? value : null;
}

/** Block body without line-ending differences or the indentation of a list item around it. */
export function plainBody(s: string) {
	const lines = s.replace(/\r\n?/g, "\n").trimEnd().split("\n");
	const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)?.[0].length ?? 0));
	return lines.map((l) => (l.trim() ? l.slice(Number.isFinite(indent) ? indent : 0) : "")).join("\n");
}

export function replaceBody(text: string, where: { start: number; end: number }, fence: string, original: string, body: string) {
	const lines = text.split("\n");
	const open = lines[where.start - 1] ?? "";
	const close = lines[where.end - 1]?.trim() ?? "";
	const marker = /^\s*(`{3,}|~{3,})\s*viz\b/i.exec(open)?.[1];
	if (
		!marker ||
		open !== fence ||
		!close.startsWith(marker) ||
		!/^(`+|~+)$/.test(close) ||
		plainBody(lines.slice(where.start, where.end - 1).join("\n")) !== plainBody(original)
	) {
		throw new Error("The note changed. Reopen Studio to edit the current block.");
	}
	if (/^\s*(`{3,}|~{3,})\s*$/m.test(body)) throw new Error("Remove fence lines from the input.");
	const cr = open.endsWith("\r") ? "\r" : "";
	// A block inside a list item keeps the item's indentation, or the list (and the fence) would end early.
	const indent = /^[ \t]*/.exec(open)?.[0] ?? "";
	lines.splice(where.start, where.end - where.start - 1, ...body.split("\n").map((line) => (line ? indent + line : line) + cr));
	return lines.join("\n");
}

type Located = { source: string; lines?: { start: number; end: number }; options: unknown };
/**
 * The block of the current note text that `target` was rendered from. Its lines
 * can be stale (Live Preview keeps a block's frame while lines above it change),
 * so it is found by its body and options, nearest to where it was.
 */
export function locateBlock<T extends Located>(blocks: T[], target: Located): T | undefined {
	const body = plainBody(target.source);
	const options = JSON.stringify(target.options);
	const near = (b: T) => Math.abs((b.lines?.start ?? 0) - (target.lines?.start ?? 0));
	const same = blocks.filter((b) => b.lines && plainBody(b.source) === body);
	const exact = same.filter((b) => JSON.stringify(b.options) === options);
	return (exact.length ? exact : same).sort((a, b) => near(a) - near(b))[0];
}

function canonical(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(canonical);
	if (!value || typeof value !== "object") return value;
	const out: Record<string, unknown> = {};
	for (const key of Object.keys(value).sort()) out[key] = canonical((value as Record<string, unknown>)[key]);
	return out;
}
/** Same spec, whatever the key order. */
export function sameSpec(a: unknown, b: unknown) {
	return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

/**
 * New body for a spec edited in Studio: keys keep their original order, a JSON
 * body stays JSON, and rows (arrays of objects or arrays) stay one per line
 * instead of growing to one line per field. `yaml` is Obsidian's stringifyYaml.
 */
export function formatSpec(data: Record<string, unknown>, initial: Record<string, unknown>, original: string, yaml: (value: unknown) => string) {
	const ordered: Record<string, unknown> = {};
	for (const key of Object.keys(initial)) if (key in data) ordered[key] = data[key];
	for (const key of Object.keys(data)) if (!(key in ordered)) ordered[key] = data[key];
	const rowList = (v: unknown): v is unknown[] => Array.isArray(v) && v.length > 0 && v.every((x) => !!x && typeof x === "object");
	const json = original.split("\n").find((l) => l.trim() && !/^\s*#/.test(l))?.trim().startsWith("{");
	if (json) {
		const fields = Object.entries(ordered).map(
			([k, v]) => "  " + JSON.stringify(k) + ": " + (rowList(v) ? "[\n" + v.map((x) => "    " + JSON.stringify(x)).join(",\n") + "\n  ]" : JSON.stringify(v))
		);
		return "{\n" + fields.join(",\n") + "\n}";
	}
	return Object.entries(ordered)
		.map(([k, v]) => {
			if (!rowList(v)) return yaml({ [k]: v }).trimEnd();
			// JSON is valid YAML flow syntax, and keeps each row on its own line.
			return (/^[A-Za-z_][\w-]*$/.test(k) ? k : JSON.stringify(k)) + ":\n" + v.map((x) => "  - " + JSON.stringify(x)).join("\n");
		})
		.join("\n");
}
