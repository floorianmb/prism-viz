import { Platform, requestUrl } from "obsidian";
import { action, line } from "../home/ui";
import { browserSignIn } from "./auth";
import { SpotifySession, position, type Playback, type Transport, type Command } from "./client";
import white from "./white.svg";
import black from "./black.svg";

const web = "https://open.spotify.com/";
const transport: Transport = async (req) => {
	const r = await requestUrl({ ...req, throw: false });
	let data: unknown;
	if (r.text)
		try {
			data = JSON.parse(r.text);
		} catch {
			if (r.status === 200) throw new Error("Invalid Spotify response.");
		}
	return { status: r.status, headers: r.headers, data };
};
async function desktopCallback() {
	if (Platform.isDesktop) return (await import("node:http")).createServer;
	throw new Error("Open Prism on your computer to connect.");
}
function external(url: string) {
	window.open(url, "_blank", "noopener,noreferrer");
}
function clock(ms: number) {
	const sec = Math.floor(ms / 1000);
	return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}
function credit(el: HTMLElement, url: string) {
	const link = el.createEl("a", {
		cls: "ph-sp-credit",
		attr: { href: url, target: "_blank", rel: "noopener noreferrer", "aria-label": "Open Spotify", title: "Open Spotify" },
	});
	for (const [cls, src] of [
		["ph-sp-light", black],
		["ph-sp-dark", white],
	])
		link.createEl("img", { cls, attr: { src, alt: "Spotify" } });
}
export class SpotifyWidget {
	private auth?: AbortController;
	private session?: SpotifySession;
	private track?: Playback | null;
	private devices: { id: string; name: string }[] = [];
	private next = 0;
	private revision = 0;
	private pending = false;
	private error = "";
	constructor(
		private client: string,
		private send = transport,
		private open = external
	) {}
	get connected() {
		return !!this.session?.connected;
	}
	get signingIn() {
		return !!this.auth;
	}
	disconnect() {
		this.auth?.abort();
		this.auth = undefined;
		this.session?.clear();
		this.session = undefined;
		this.pending = false;
		this.next = 0;
		this.track = undefined;
		this.devices = [];
		this.error = "";
		this.revision++;
	}
	private async signIn() {
		const client = this.client;
		if (this.signingIn || this.connected) return;
		const abort = new AbortController();
		this.auth = abort;
		const session = new SpotifySession(client, this.send);
		this.revision++;
		this.error = "";
		try {
			const createServer = await desktopCallback();
			const grant = await browserSignIn(client, abort.signal, this.open, createServer);
			if (abort.signal.aborted) return;
			await session.exchange(grant);
			if (abort.signal.aborted) return;

			this.session = session;
			this.next = 0;
		} catch (e) {
			if (!abort.signal.aborted) this.error = e instanceof Error ? e.message : "Sign-in failed.";
		} finally {
			if (this.session !== session) session.clear();
			if (this.auth === abort) {
				this.auth = undefined;
				this.revision++;
			}
		}
	}
	private async run(command?: Command | "start", value?: number, device?: string) {
		const session = this.session;
		if (!session?.connected || this.pending || Date.now() < session.retryAt) return;
		this.pending = true;
		try {
			if (command === "start" && device) await session.start(device);
			const result = command === "start" ? null : await session.player(command, value);
			if (this.session !== session) return;
			const available = !command && result === null ? await session.available() : [];
			if (this.session !== session) return;
			this.error = "";
			if (!command) {
				this.track = result;
				this.devices = available;
				this.next =
					Date.now() +
					(result?.playing ? Math.min(20000, Math.max(3000, result.length - result.progress + 800)) : result ? 30000 : 12000);
			} else this.next = Date.now() + 650;
		} catch (e) {
			if (this.session !== session) return;
			this.track = undefined;
			this.devices = [];
			this.error = e instanceof Error ? e.message : "Could not read playback.";
			this.next = Math.max(Date.now() + 60000, session.retryAt);
		} finally {
			if (this.session === session) {
				this.pending = false;
				this.revision++;
			}
		}
	}
	draw(el: HTMLElement) {
		if (el.inert) {
			credit(el, web);
			el.createDiv({ cls: "ph-hint", text: "Sign in on the card to control playback on your active Spotify device." });
			return;
		}
		let rendered = -1;
		let progress: (() => void) | undefined;
		let previousTrack: Playback | null | undefined;
		const tick = () => {
			if (this.connected && Date.now() >= this.next && el.isConnected && !el.ownerDocument.hidden && el.getClientRects().length)
				void this.run();
			if (rendered !== this.revision) {
				// Keep the keyboard focus and the seek handle stable during periodic refresh.
				if (
					previousTrack &&
					this.track &&
					previousTrack.link === this.track.link &&
					previousTrack.title === this.track.title &&
					previousTrack.playing === this.track.playing &&
					previousTrack.device === this.track.device &&
					previousTrack.volume === this.track.volume &&
					previousTrack.shuffle === this.track.shuffle &&
					previousTrack.restricted === this.track.restricted &&
					JSON.stringify(previousTrack.blocked) === JSON.stringify(this.track.blocked)
				) {
					previousTrack = this.track;
				} else {
					el.empty();
					previousTrack = this.track;
					progress = this.render(el);
				}
				rendered = this.revision;
			}
			progress?.();
		};
		tick();
		return tick;
	}
	private render(el: HTMLElement) {
		const top = line(el);
		top.addClass("ph-sp-top");
		credit(top, this.track?.link ?? web);
		const hint = (text: string) => el.createDiv({ cls: "ph-hint", text, attr: { role: "status" } });
		if (this.signingIn) {
			hint("Finish signing in in your browser. Return here when you’re done.");
			action(el, "Cancel sign-in", "x", () => this.disconnect());
			return;
		}
		if (!this.connected) {
			hint(this.error || "Play and pause music on your devices with Spotify Premium.");
			action(el, "Connect Spotify", "", () => this.signIn(), "mod-cta");
			return;
		}
		action(top, "Refresh playback", "refresh-cw", () => this.run(), "ph-icon");
		action(top, "Disconnect Spotify", "log-out", () => this.disconnect(), "ph-icon");
		const t = this.track;
		if (!t) {
			if (t === null && this.devices.length) {
				if (this.devices.length > 1) hint("Where do you want to listen?");
				for (const device of this.devices) {
					const btn = action(el, "Play on " + device.name, "play", () => this.run("start", undefined, device.id), "ph-note");
					btn.addClass("ph-sp-start");
				}
			} else {
				hint(this.error || (t === null ? "Open Spotify and start a song. It will appear here." : "Checking playback…"));
				if (t === null) action(el, "Open Spotify", "external-link", () => this.open(web));
			}
			return;
		}
		const meta = el.createEl("a", {
			cls: "ph-sp-track",
			attr: { href: t.link, rel: "noopener noreferrer", target: "_blank", title: t.title + " · " + t.by },
		});
		if (t.cover) {
			const img = meta.createEl("img", { attr: { alt: "", referrerpolicy: "no-referrer" } });
			img.onerror = () => img.remove();
			img.src = t.cover;
		}
		const labels = meta.createDiv();
		labels.createEl("strong", { text: (t.explicit ? "🅴 " : "") + t.title });
		labels.createDiv({ cls: "ph-hint", text: t.by });
		const seek = line(el);
		seek.addClass("ph-seek");
		const time = seek.createSpan("ph-hint");
		const slider = seek.createEl("input", {
			type: "range",
			attr: { "aria-label": "Playback position", min: "0", max: String(t.length), step: "1000" },
		});
		seek.createSpan({ cls: "ph-hint", text: clock(t.length) });
		slider.disabled = t.restricted || !!t.blocked.seeking || !t.length;
		let moving = false;
		slider.oninput = () => {
			moving = true;
			time.setText(clock(slider.valueAsNumber));
		};
		slider.onchange = () => {
			moving = false;
			void this.run("seek", slider.valueAsNumber);
		};
		slider.onblur = () => {
			moving = false;
		};
		const row = line(el);
		row.addClass("ph-transport", "ph-sp-transport");
		const button = (label: string, icon: string, cmd: Command, blocked: unknown, primary = false) => {
			const b = action(
				row,
				label,
				icon,
				() => this.run(cmd, cmd === "shuffle" && !t.shuffle ? 1 : 0),
				primary ? "ph-icon mod-cta" : "ph-icon"
			);
			b.disabled = t.restricted || !!blocked;
			return b;
		};
		const shuffle = button("Shuffle", "shuffle", "shuffle", t.blocked.toggling_shuffle);
		shuffle.setAttribute("aria-pressed", String(t.shuffle));
		button("Previous track", "skip-back", "previous", t.blocked.skipping_prev);
		if (t.playing) button("Pause", "pause", "pause", t.blocked.pausing, true);
		else button("Play", "play", "play", t.blocked.resuming, true);
		button("Next track", "skip-forward", "next", t.blocked.skipping_next);
		const device = line(el);
		device.addClass("ph-sp-device");
		device.createSpan({ cls: "ph-hint", text: t.device || "Active device", attr: { title: t.device } });
		if (t.volume !== null && !t.restricted) {
			const volume = device.createEl("input", {
				type: "range",
				attr: { "aria-label": "Volume", min: "0", max: "100", value: String(t.volume) },
			});
			volume.onchange = () => void this.run("volume", volume.valueAsNumber);
		}
		if (t.restricted) hint("This device does not accept controls.");
		return () => {
			if (moving || !this.track) return;
			const n = position(this.track);
			slider.value = String(n);
			slider.setAttribute("aria-valuetext", clock(n));
			time.setText(clock(n));
		};
	}
}
