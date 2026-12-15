import type { ChildProcessByStdio } from "node:child_process";
import type { Readable, Writable } from "node:stream";
import { message, parseTrack, requestTimeout, type Command, type Snapshot } from "./client";

export type Helper = ChildProcessByStdio<Writable, Readable, null>;
// Spawning lives in spawn.ts so this class has no Obsidian or Node import and can be tested.
export type Opener = () => Promise<Helper | undefined>;

// Keep one interpreter warm between visible polls, then close it when the card
// goes offscreen or Home is closed. Requests run strictly one after another, so
// overlapping calls share one helper and never overwrite each other's reply.
export class MacPlayer {
	private child?: Helper;
	private queue: Promise<unknown> = Promise.resolve();
	private pending?: (value: Snapshot) => void;
	private timer?: number;
	private generation = 0;

	constructor(private open: Opener) {}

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
		const generation = this.generation;
		const run = this.queue.then(() => {
			// close() ran while this call waited: do not start a helper nobody wants.
			if (generation !== this.generation) return "unavailable" as const;
			return this.send(line);
		});
		this.queue = run.catch(() => undefined);
		return run;
	}

	private async send(line: string): Promise<Snapshot> {
		const first = !this.child;
		if (!this.child) {
			const current = this.generation;
			const child = await this.open();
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
			this.timer = window.setTimeout(() => this.close(), requestTimeout(first));
			child.stdin.write(line);
		});
	}
}
