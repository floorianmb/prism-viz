import { scopes } from "./auth";
export type Request = { url: string; method: string; headers: Record<string, string>; body?: string };
export type ResponseData = { status: number; headers: Record<string, string>; data: unknown };
export type Transport = (req: Request) => Promise<ResponseData>;
export type Command = "play" | "pause" | "previous" | "next" | "seek" | "volume" | "shuffle";
const api = "https://api.spotify.com/v1/me/player";
const tokenUrl = "https://accounts.spotify.com/api/token";
const record = (v: unknown): Record<string, unknown> => (v !== null && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
export function playback(raw: unknown) {
	const data = record(raw),
		device = record(data.device),
		item = record(data.item),
		album = record(item.album);
	if (!data.device || device.is_private_session === true || data.currently_playing_type === "ad" || !item.name) return null;
	const images = Array.isArray(album.images) ? album.images.map(record) : [];
	const cover = images.map((img) => str(img.url)).find((url) => /^https:\/\/i\.scdn\.co\/image\/[a-z0-9]+$/i.test(url));
	const url = str(record(item.external_urls).spotify);
	const by = Array.isArray(item.artists) ? item.artists.map((a) => str(record(a).name)).join(", ") : str(record(item.show).name);
	const length = num(item.duration_ms);
	return {
		device: str(device.name),
		restricted: !!device.is_restricted,
		title: str(item.name),
		by,
		cover,
		link: /^https:\/\/open\.spotify\.com\/(track|episode)\/[a-z0-9]+$/i.test(url) ? url : "https://open.spotify.com/",
		explicit: !!item.explicit,
		progress: Math.min(length, num(data.progress_ms)),
		length,
		playing: data.is_playing === true,
		volume:
			device.supports_volume !== false && typeof device.volume_percent === "number" ? Math.min(100, num(device.volume_percent)) : null,
		shuffle: data.shuffle_state === true,
		blocked: record(record(data.actions).disallows),
		at: Date.now(),
	};
}
export type Playback = NonNullable<ReturnType<typeof playback>>;
export function position(track: Playback) {
	return Math.min(track.length, track.progress + (track.playing ? Math.max(0, Date.now() - track.at) : 0));
}

export function devices(raw: unknown) {
	const list = record(raw).devices;
	if (!Array.isArray(list)) return [];
	return list
		.map(record)
		.filter((d) => str(d.id) && str(d.name) && !d.is_private_session && !d.is_restricted)
		.map((d) => ({ id: str(d.id), name: str(d.name) }));
}

export class SpotifySession {
	private access = "";
	private refresh = "";
	private expires = 0;
	private active = true;
	retryAt = 0;
	constructor(
		private client: string,
		private send: Transport
	) {}
	get connected() {
		return this.active && !!this.access;
	}
	clear() {
		this.active = false;
		this.access = this.refresh = "";
		this.expires = 0;
	}
	private async request(req: Request) {
		if (!this.active) throw new Error("Session ended.");
		if (Date.now() < this.retryAt) throw new Error("Spotify needs a break. Try again later.");
		const result = await this.send(req).catch(() => {
			throw new Error("Could not reach Spotify. Check your connection.");
		});
		if (!this.active) throw new Error("Session ended.");
		if (result.status === 429) {
			const seconds = Number(result.headers["retry-after"] ?? result.headers["Retry-After"]);
			const wait = Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
			this.retryAt = Date.now() + wait * 1000;
			throw new Error("Spotify request limit reached. Try again in " + wait + " seconds.");
		}
		return result;
	}
	async exchange(params: Record<string, string>) {
		const result = await this.request({
			url: tokenUrl,
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams(params).toString(),
		});
		const data = record(result.data);
		if (result.status >= 500) throw new Error("Spotify is temporarily unavailable.");
		if (
			result.status !== 200 ||
			!str(data.access_token) ||
			!num(data.expires_in) ||
			(typeof data.scope === "string" && !scopes.split(" ").every((s) => str(data.scope).split(" ").includes(s)))
		) {
			this.clear();
			throw new Error("Spotify sign-in expired or missing permissions. Connect again.");
		}
		this.access = str(data.access_token);
		this.refresh = str(data.refresh_token) || this.refresh;
		this.expires = Date.now() + num(data.expires_in) * 1000;
	}
	private async renew() {
		if (!this.refresh) {
			this.clear();
			throw new Error("Please sign in again.");
		}
		await this.exchange({ grant_type: "refresh_token", client_id: this.client, refresh_token: this.refresh });
	}
	private async authorized(method: string, url: string, body?: string) {
		if (!this.connected) throw new Error("Please sign in again.");
		const call = () =>
			this.request({
				method,
				url,
				headers: { Authorization: "Bearer " + this.access, ...(body ? { "Content-Type": "application/json" } : {}) },
				body,
			});
		if (Date.now() >= this.expires - 30000) await this.renew();
		let result = await call();
		if (result.status === 401) {
			await this.renew();
			result = await call();
		}
		if (result.status === 401) {
			this.clear();
			throw new Error("Please reconnect your Spotify account.");
		}
		if (result.status === 403) throw new Error("Check Premium, app access and device permissions.");
		if (result.status === 404 || result.status === 204) return null;
		if (result.status < 200 || result.status >= 300) throw new Error("Spotify could not complete this request.");
		return result.data;
	}
	async available() {
		return devices(await this.authorized("GET", api + "/devices"));
	}
	async start(device: string) {
		await this.authorized("PUT", api, JSON.stringify({ device_ids: [device], play: true }));
	}
	async player(command?: Command, value = 0) {
		if (!this.connected) throw new Error("Please sign in again.");
		const method = !command ? "GET" : command === "previous" || command === "next" ? "POST" : "PUT";
		const n = num(value);
		const query =
			command === "seek"
				? "?position_ms=" + n
				: command === "volume"
					? "?volume_percent=" + Math.min(100, n)
					: command === "shuffle"
						? "?state=" + String(!!n)
						: "";
		const url = api + (command ? "/" + command + query : "");
		return playback(await this.authorized(method, url));
	}
}
