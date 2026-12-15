export function tableRef(src: unknown): string | number | null {
	if (typeof src !== "string") return null;
	const value = src.trim();
	if (/^#\d+$/.test(value)) return Number(value.slice(1));
	if (/^table:/i.test(value)) return value.slice(6).trim();
	return value.startsWith("^") ? value : null;
}
export function replaceBody(text: string, where: { start: number; end: number }, fence: string, original: string, body: string) {
	const lines = text.split("\n");
	const open = lines[where.start - 1] ?? "";
	const close = lines[where.end - 1]?.trim() ?? "";
	const marker = /^\s*(`{3,}|~{3,})\s*viz\b/i.exec(open)?.[1];
	const normalize = (s: string) => s.replace(/\r\n?/g, "\n").trimEnd();
	if (
		!marker ||
		open !== fence ||
		!close.startsWith(marker) ||
		!/^(`+|~+)$/.test(close) ||
		normalize(lines.slice(where.start, where.end - 1).join("\n")) !== normalize(original)
	) {
		throw new Error("The note changed. Reopen Studio to edit the current block.");
	}
	if (/^\s*(`{3,}|~{3,})\s*$/m.test(body)) throw new Error("Remove fence lines from the input.");
	const cr = open.endsWith("\r") ? "\r" : "";
	lines.splice(where.start, where.end - where.start - 1, ...body.split("\n").map((line) => line + cr));
	return lines.join("\n");
}
