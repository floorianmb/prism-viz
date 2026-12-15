import type { Board, Memory } from "./model";

// Only follow stored vault paths. Package templates, free text and code are
// independent of this vault. Keep unchanged boards referentially stable.
export function renameBoard(board: Board, from: string, to: string, folder: boolean): Board {
	const move = (path: string) => (path === from ? to : folder && path.startsWith(from + "/") ? to + path.slice(from.length) : path);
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
					const next = !folder && from.endsWith(".md") && path + ".md" === from ? to : move(path);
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
