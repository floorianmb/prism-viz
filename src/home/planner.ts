import { noteTasks } from "../noteInfo";

export function localDay(d: Date): string {
	return [
		String(d.getFullYear()).padStart(4, "0"),
		String(d.getMonth() + 1).padStart(2, "0"),
		String(d.getDate()).padStart(2, "0"),
	].join("-");
}

// Calendar dates are civil days. Avoid local midnight differences across DST transitions.
export function validDay(value: string) {
	return /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) && new Date(value + "T00:00:00Z").toJSON()?.slice(0, 10) === value;
}
export function daysBetween(from: string, to: string) {
	return (Date.parse(to) - Date.parse(from)) / 86400000;
}

export function dueTasks(text: string, cache: Parameters<typeof noteTasks>[1]) {
	return noteTasks(text, cache).flatMap((task) => {
		if (task.status !== " ") return [];
		const tag = /\[due::\s*(\d{4}-\d{2}-\d{2})\s*\]/i.exec(task.text);
		const due = task.due ?? tag?.[1];
		if (!due || !validDay(due)) return [];
		return [{ day: due, title: tag ? task.text.replace(tag[0], "").trim() : task.text, line: task.line - 1 }];
	});
}

export function prose(source: string) {
	let fence = "";
	const out: string[] = [];
	for (const line of source.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*\r?(?:\n|$)/, "").split(/\r?\n/)) {
		const trimmed = line.trim();
		const token = /^(?:\x60{3,}|~{3,})/.exec(trimmed)?.[0];
		if (fence) {
			if (token === trimmed && token.startsWith(fence)) fence = "";
			continue;
		}
		if (token) {
			fence = token;
			continue;
		}
		out.push(line);
	}
	return out
		.join(" ")
		.replace(/<!--[\s\S]*?-->|%%[\s\S]*?%%/g, " ")
		.replace(/!?\[\[([^\]|]*\|)?([^\]]+)\]\]/g, "$2")
		.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
		.replace(/(?:^|\s)[#>*_-]+\s+|[*_\x60]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

export function wordCount(source: string) {
	return prose(source).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:[’'-][\p{L}\p{M}\p{N}]+)*/gu)?.length ?? 0;
}
