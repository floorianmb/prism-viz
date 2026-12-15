import type { Board, Memory } from "./model";

// Obsidian resolves link names without regard to case.
const stem = (path: string) => path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/i, "").toLowerCase();

// Only follow stored vault paths. Package templates, free text and code are
// independent of this vault. Keep unchanged boards referentially stable.
// A shortcut may name a note without its folder. `resolves` says whether such a
// name still finds a note after the move: if not, it pointed to the renamed one.
export function renameBoard(
	board: Board,
	from: string,
	to: string,
	folder: boolean,
	resolves: (name: string) => boolean = () => true
): Board {
	const move = (path: string) => (path === from ? to : folder && path.startsWith(from + "/") ? to + path.slice(from.length) : path);
	const bare = (path: string) =>
		!folder && from.endsWith(".md") && !path.includes("/") && stem(path) === stem(from) && stem(to) !== stem(from) && !resolves(path);
	const cover = board.cover && move(board.cover);
	let changed = cover !== board.cover;
	const tiles = board.tiles.map((tile) => {
		const note = tile.note && move(tile.note);
		const scope = folder && tile.folder ? move(tile.folder) : tile.folder;
		let text = tile.text;
		if (tile.kind === "pins" && text) {
			text = text
				.split("\n")
				.map((line) => {
					const path = line.trim();
					const next = (!folder && from.endsWith(".md") && path + ".md" === from) || bare(path) ? to : move(path);
					return next === path ? line : next;
				})
				.join("\n");
		}
		if (note === tile.note && scope === tile.folder && text === tile.text) return tile;
		changed = true;
		const updated = { ...tile };
		if (note !== tile.note) updated.note = note;
		if (scope !== tile.folder) updated.folder = scope;
		if (text !== tile.text) updated.text = text;
		return updated;
	});
	return changed ? { ...board, tiles, cover } : board;
}

// Removed cards are still available to Undo during the session, but their
// scratch text and private activity must not linger in the saved settings.
export function activeMemory(board: Board, memory: Record<string, Memory>) {
	const active = new Set(board.tiles.map((t) => t.id));
	return Object.fromEntries(Object.entries(memory).filter(([id]) => active.has(id)));
}
