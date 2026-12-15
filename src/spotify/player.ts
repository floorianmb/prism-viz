import { Platform } from "obsidian";
import { message, parseTrack, script, type Command, type Snapshot } from "./client";

async function openPlayer() {
	if (Platform.isDesktop && Platform.isMacOS) {
		const { spawn } = await import("node:child_process");
		return spawn("/usr/bin/osascript", ["-l", "JavaScript", "-e", script], {
			stdio: ["pipe", "pipe", "ignore"],
			shell: false,
		});
	}
}

// The widget serializes requests. Keep one interpreter warm between visible
// polls, then close it when the card goes offscreen or Home is closed.
export class MacPlayer {
	private child?: Awaited<ReturnType<typeof openPlayer>>;
	private pending?: (value: Snapshot) => void;
	private timer?: number;
	private generation = 0;

	close() {
		this.generation++;
		window.clearTimeout(this.timer);
		const child = this.child;
		this.child = undefined;
		child?.kill();
		this.pending?.("unavailable");
		this.pending = undefined;
	}

	async request(command: Command, seconds?: number): Promise<Snapshot> {
		const line = message(command, seconds);
		if (!this.child) {
			const current = this.generation;
			const child = await openPlayer();
			if (!child) return "missing";
			if (current !== this.generation) {
				child.kill();
				return "unavailable";
			}
			this.child = child;
			const stop = () => {
				if (this.child === child) this.close();
			};
			child.on("error", stop);
			child.on("exit", stop);
			child.stdin.on("error", stop);
			child.stdout.on("error", stop);
			let buffer = "";
			child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
				if (this.child !== child) return;
				buffer += chunk;
				if (buffer.length > 16384 || !this.pending) return stop();
				if (!buffer.endsWith("\n")) return;
				try {
					const result = parseTrack(buffer);
					buffer = "";
					window.clearTimeout(this.timer);
					this.timer = window.setTimeout(stop, 12000);
					this.pending(result);
					this.pending = undefined;
				} catch {
					stop();
				}
			});
		}
		const child = this.child;
		window.clearTimeout(this.timer);
		return new Promise<Snapshot>((resolve) => {
			this.pending = resolve;
			this.timer = window.setTimeout(() => this.close(), 30000);
			child.stdin.write(line);
		});
	}
}
