import { type App, Platform, setIcon } from "obsidian";
import { action, line } from "../home/ui";
import { argumentsFor, parseTrack, elapsed, type Command, type Snapshot, type Track } from "./client";
import white from "./white.svg";
import black from "./black.svg";

async function localPlayer(command: Command, seconds?: number): Promise<Snapshot> {
	if (Platform.isDesktop && Platform.isMacOS) {
		const { execFile } = await import("node:child_process");
		const args = argumentsFor(command, seconds);
		return new Promise((resolve, reject) => {
			execFile("/usr/bin/osascript", args, { timeout: 30000, maxBuffer: 16384, encoding: "utf8", shell: false }, (err, stdout) => {
				if (err) {
					reject(new Error("Spotify did not respond."));
					return;
				}
				try {
					resolve(parseTrack(stdout));
				} catch {
					resolve("unavailable");
				}
			});
		});
	}
	return "missing";
}
function clock(seconds: number) {
	return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
function brand(el: HTMLElement, link?: string) {
	const logo = link
		? el.createEl("a", { attr: { href: link, target: "_blank", rel: "noopener noreferrer", "aria-label": "Open in Spotify" } })
		: el.createSpan();
	logo.addClass("ph-sp-credit");
	for (const [cls, src] of [
		["ph-sp-light", black],
		["ph-sp-dark", white],
	])
		logo.createEl("img", { cls, attr: { src, alt: "Spotify" } });
}
const key = (id: string) => "prism-local-player-" + id;
const statusText = {
	closed: "Open Spotify on this Mac and start a song.",
	missing: "Install the Spotify desktop app on this Mac.",
	idle: "Play a song in Spotify to see it here.",
	unavailable: "Couldn’t read this track. Check Spotify and try again.",
	denied: "Allow Obsidian to control Spotify in System Settings → Privacy & Security → Automation.",
};
export class SpotifyWidget {
	private snapshot?: Snapshot;
	private next = 0;
	private generation = 0;
	private pending = false;
	private queued?: [Command, number?];
	constructor(
		private app: App,
		private read = localPlayer
	) {}
	// Only a deliberate gallery action on this machine enables automatic reading.
	// A synced or shared layout will ask locally, even if macOS already permits automation.
	enable(id: string) {
		this.app.saveLocalStorage(key(id), true);
	}
	clear() {
		this.generation++;
		this.queued = undefined;
		this.snapshot = undefined;
		this.next = 0;
	}
	private async update(command: Command = "read", seconds?: number) {
		if (this.pending) {
			if (command !== "read") this.queued = [command, seconds];
			return;
		}
		const current = this.generation;
		this.pending = true;
		try {
			const result = await this.read(command, seconds).catch(() => "unavailable" as const);
			if (current !== this.generation) return;
			this.snapshot = result;
			this.next =
				Date.now() +
				(result === "denied" || result === "missing" || result === "unavailable"
					? Infinity
					: typeof result === "string"
						? 10000
						: command === "read"
							? 4500
							: 900);
		} finally {
			this.pending = false;
			const queued = this.queued;
			this.queued = undefined;
			if (queued) void this.update(...queued);
		}
	}
	draw(el: HTMLElement, id: string, showArtwork: boolean) {
		const hint = (text: string) => el.createDiv({ cls: "ph-hint", text, attr: { role: "status" } });
		if (el.inert) {
			brand(el);
			hint("Shows the current track from Spotify on this Mac.");
			return;
		}
		let enabled = this.app.loadLocalStorage(key(id)) === true;
		let last = "";
		let refresh: ((t: Track) => void) | undefined;
		const tick = () => {
			if (!enabled) return;
			if (Date.now() >= this.next && el.isConnected && !el.ownerDocument.hidden && el.getClientRects().length) {
				const box = el.getBoundingClientRect();
				const panel = el.closest(".ph-main")?.getBoundingClientRect();
				if (!panel || (box.top < panel.bottom && box.bottom > panel.top)) void this.update();
			}
			const track = this.snapshot;
			const signature = !track
				? "waiting"
				: typeof track === "string"
					? track
					: JSON.stringify([
							track.link,
							track.title,
							track.artist,
							track.state,
							track.duration,
							showArtwork ? track.artwork : undefined,
						]);
			if (signature !== last) {
				last = signature;
				el.empty();
				refresh = undefined;
				if (!track || typeof track === "string") {
					brand(el);
					hint(track ? statusText[track] : "Checking Spotify…");
					if (track && track !== "missing") {
						const retry = action(
							el,
							"Try again",
							"refresh-cw",
							async () => {
								retry.disabled = true;
								try {
									await this.update();
								} finally {
									retry.disabled = false;
								}
							},
							"ph-quiet"
						);
					}
				} else refresh = this.render(el, track, showArtwork);
			}
			if (track && typeof track !== "string") refresh?.(track);
		};
		if (enabled) tick();
		else {
			brand(el);
			hint(
				showArtwork ? "Show this Mac’s current song and load its cover from Spotify." : "Show what’s playing in Spotify on this Mac."
			);
			action(
				el,
				"Show current song",
				"music-2",
				() => {
					this.enable(id);
					enabled = true;
					tick();
				},
				"mod-cta"
			);
		}
		return tick;
	}
	private render(el: HTMLElement, t: Track, showArtwork: boolean) {
		const playing = t.state === "playing";
		const head = line(el);
		head.addClass("ph-sp-top");
		brand(head, t.link);
		head.createSpan({ cls: "ph-hint", text: playing ? "Playing" : "Paused" });
		const meta = el.createDiv("ph-sp-track");
		const sleeve = meta.createSpan("ph-sp-record");
		setIcon(sleeve, playing ? "audio-lines" : "music-2");
		if (showArtwork && t.artwork) {
			const cover = sleeve.createEl("img", {
				cls: "ph-sp-cover",
				attr: { alt: "", referrerpolicy: "no-referrer", loading: "lazy", decoding: "async" },
			});
			cover.onerror = () => cover.remove();
			cover.onload = () => cover.addClass("is-loaded");
			cover.src = t.artwork;
		}

		const labels = meta.createDiv();
		labels.createEl("strong", { text: t.title, attr: { title: t.title } });
		labels.createDiv({ cls: "ph-hint", text: t.artist, attr: { title: t.artist } });
		const seek = line(el);
		seek.addClass("ph-seek");
		const time = seek.createSpan("ph-hint");
		const slider = seek.createEl("input", {
			type: "range",
			attr: { "aria-label": "Playback position", min: "0", max: String(Math.floor(t.duration)), step: "1" },
		});
		seek.createSpan({ cls: "ph-hint", text: clock(t.duration) });
		slider.disabled = t.duration < 1;
		let moving = false;
		slider.oninput = () => {
			moving = true;
			time.setText(clock(slider.valueAsNumber));
		};
		slider.onchange = async () => {
			moving = true;
			await this.update("seek", slider.valueAsNumber);
			moving = false;
		};
		slider.onblur = () => {
			moving = false;
		};
		const row = line(el);
		row.addClass("ph-transport", "ph-sp-transport");
		action(row, "Previous track", "skip-back", () => this.update("previous"), "ph-icon");
		action(
			row,
			playing ? "Pause" : "Play",
			playing ? "pause" : "play",
			() => this.update(playing ? "pause" : "play"),
			"ph-icon mod-cta"
		);
		action(row, "Next track", "skip-forward", () => this.update("next"), "ph-icon");
		return (track: Track) => {
			if (moving) return;
			const n = elapsed(track);
			slider.value = String(n);
			slider.setAttribute("aria-valuetext", clock(n));
			time.setText(clock(n));
		};
	}
}
