import { type App, setIcon } from "obsidian";
import { action, line } from "../home/ui";
import { playbackCheck, pollDelay, preview, elapsed, type Command, type Snapshot, type Track } from "./client";
import white from "./white.svg";
import black from "./black.svg";
import { MacPlayer } from "./player";
import { openPlayer } from "./spawn";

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
	private failures = 0;
	private queued: [Command, number?][] = [];
	private player = new MacPlayer(openPlayer);
	private views = new Map<HTMLElement, () => void>();
	private verify?: number;
	private intent?: { state: Track["state"]; at: number };
	private read = this.player.request.bind(this.player);
	constructor(private app: App) {}
	// Only a deliberate gallery action on this machine enables automatic reading.
	// A synced or shared layout will ask locally, even if macOS already permits automation.
	enable(id: string) {
		this.app.saveLocalStorage(key(id), true);
	}
	clear() {
		this.generation++;
		this.queued = [];
		this.pending = false;
		this.views.clear();
		this.player.close();
		window.clearTimeout(this.verify);
		this.intent = undefined;
		this.snapshot = undefined;
		this.next = 0;
		this.failures = 0;
	}
	// A manual retry starts the backoff over.
	private async retry() {
		this.failures = 0;
		await this.update();
	}
	private paint() {
		for (const [el, refresh] of this.views) {
			if (el.isConnected) refresh();
			else this.views.delete(el);
		}
	}
	private async update(command: Command = "read", seconds?: number) {
		if (command !== "read" && this.snapshot && typeof this.snapshot !== "string") {
			this.snapshot = preview(this.snapshot, command, seconds);
			this.paint();
		}
		if (this.pending) {
			if (command !== "read") this.queued.push([command, seconds]);
			return;
		}
		window.clearTimeout(this.verify);
		const current = this.generation;
		this.pending = true;
		// Finish commands in order. Never let a poll or an earlier click overwrite
		// the user's most recent intent while another command is in flight.
		let result: Snapshot;
		while (true) {
			result = await this.read(command, seconds).catch(() => "unavailable" as const);
			if (current !== this.generation) return;
			if (command === "play" || command === "pause") {
				this.intent = { state: command === "play" ? "playing" : "paused", at: performance.now() };
			} else if (command === "previous" || command === "next") {
				this.intent = undefined;
			}
			const queued = this.queued.shift();
			if (!queued || typeof result === "string") break;
			[command, seconds] = queued;
		}
		this.queued = [];
		this.pending = false;
		if (typeof result === "string") {
			this.intent = undefined;
			this.snapshot = result;
			this.failures = result === "unavailable" ? this.failures + 1 : 0;
			this.next = Date.now() + pollDelay(result, this.failures);
		} else {
			const delay = this.intent && playbackCheck(this.intent.state, result.state, performance.now() - this.intent.at);
			const previous = this.snapshot;
			const awaitingSeek =
				command === "seek" && previous && typeof previous !== "string" && Math.abs(previous.position - result.position) > 1;
			if (delay === undefined) {
				this.intent = undefined;
				if (!awaitingSeek) this.snapshot = result;
			}
			this.failures = 0;
			this.next = Date.now() + 4500;
			if (delay !== undefined || awaitingSeek || command === "next" || command === "previous")
				this.verify = window.setTimeout(() => void this.update(), delay ?? 150);
		}
		this.paint();
	}
	draw(el: HTMLElement, id: string, showArtwork: boolean) {
		const hint = (text: string) => el.createDiv({ cls: "ph-hint", text, attr: { role: "status" } });
		if (el.inert) {
			brand(el);
			hint("Shows the current track from Spotify on this Mac.");
			return;
		}
		for (const view of this.views.keys()) if (!view.isConnected) this.views.delete(view);
		let enabled = this.app.loadLocalStorage(key(id)) === true;
		let last = "";
		let refresh: ((t: Track) => void) | undefined;
		const paint = () => {
			const track = this.snapshot;
			const signature = !track
				? "waiting"
				: typeof track === "string"
					? track
					: JSON.stringify([track.link, track.title, track.artist, track.duration, showArtwork ? track.artwork : undefined]);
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
									await this.retry();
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
		const tick = () => {
			if (!enabled) return;
			this.views.set(el, paint);
			if (Date.now() >= this.next && el.isConnected && !el.ownerDocument.hidden && el.getClientRects().length) {
				const box = el.getBoundingClientRect();
				const panel = el.closest(".ph-main")?.getBoundingClientRect();
				if (!panel || (box.top < panel.bottom && box.bottom > panel.top)) void this.update();
			}
			paint();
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
		let playing = t.state === "playing";
		const head = line(el);
		head.addClass("ph-sp-top");
		brand(head, t.link);
		const status = head.createSpan({ cls: "ph-hint", text: playing ? "Playing" : "Paused" });
		const meta = el.createDiv("ph-sp-track");
		const sleeve = meta.createSpan("ph-sp-record");
		const fallback = sleeve.createSpan();
		setIcon(fallback, playing ? "audio-lines" : "music-2");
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
		slider.onchange = () => {
			moving = false;
			void this.update("seek", slider.valueAsNumber);
		};
		slider.onblur = () => {
			moving = false;
		};
		const row = line(el);
		row.addClass("ph-transport", "ph-sp-transport");
		action(row, "Previous track", "skip-back", () => this.update("previous"), "ph-icon");
		const toggle = action(
			row,
			playing ? "Pause" : "Play",
			playing ? "pause" : "play",
			() => this.update(playing ? "pause" : "play"),
			"ph-icon mod-cta"
		);
		action(row, "Next track", "skip-forward", () => this.update("next"), "ph-icon");
		return (track: Track) => {
			if (playing !== (track.state === "playing")) {
				playing = track.state === "playing";
				status.setText(playing ? "Playing" : "Paused");
				toggle.title = playing ? "Pause" : "Play";
				toggle.setAttribute("aria-label", toggle.title);
				setIcon(toggle.firstElementChild as HTMLElement, playing ? "pause" : "play");
				setIcon(fallback, playing ? "audio-lines" : "music-2");
			}
			if (moving) return;
			const n = elapsed(track);
			slider.value = String(n);
			slider.setAttribute("aria-valuetext", clock(n));
			time.setText(clock(n));
		};
	}
}
