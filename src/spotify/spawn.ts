import { Platform } from "obsidian";
import { script } from "./client";

// Desktop macOS only; the Node import stays lazy so mobile never loads it.
export async function openPlayer() {
	if (Platform.isDesktop && Platform.isMacOS) {
		const { spawn } = await import("node:child_process");
		return spawn("/usr/bin/osascript", ["-l", "JavaScript", "-e", script], {
			stdio: ["pipe", "pipe", "ignore"],
			shell: false,
		});
	}
}
