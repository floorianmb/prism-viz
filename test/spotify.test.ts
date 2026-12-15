import { test } from "node:test";
import assert from "node:assert/strict";
import { authorization, redirect, scopes } from "../src/spotify/auth";
import { devices, playback, SpotifySession, type Request, type ResponseData } from "../src/spotify/client";
import { cleanWidget } from "../src/home/model";

const id = "a".repeat(32);
const ok = { status: 200, headers: {}, data: { access_token: "access", refresh_token: "refresh", expires_in: 3600, scope: scopes } };
function mock(...responses: ResponseData[]) {
	const calls: Request[] = [];
	const session = new SpotifySession(id, async (request) => {
		calls.push(request);
		return responses.shift()!;
	});
	return { calls, session };
}
test("Spotify login uses distinct state, verifier and S256 challenge, no client secret", async () => {
	const auth = await authorization(id);
	const params = new URL(auth.url).searchParams;
	assert.notEqual(auth.state, (await authorization(id)).state);
	assert.equal(params.get("redirect_uri"), redirect);
	assert.equal(params.get("code_challenge_method"), "S256");
	assert.equal(
		params.get("code_challenge"),
		Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(auth.verifier))).toString("base64url")
	);
	assert.equal(params.get("scope"), "user-read-playback-state user-modify-playback-state");
	assert.ok(!auth.url.includes(auth.verifier) && !params.has("client_secret"));
});
test("Now playing does not export credentials, a device or user data", () => {
	assert.deepEqual(
		cleanWidget({ kind: "spotify", client: "private", note: "hidden", access_token: "secret", device: "home", text: "hidden" }),
		{ kind: "spotify", title: "Now playing", color: "Auto", span: 1 }
	);
});
test("Spotify respects private playback and ignores unexpected artwork and links", () => {
	const data = {
		device: { name: "Phone" },
		item: {
			name: "Demo",
			album: { images: [{ url: "https://other.invalid/image" }] },
			external_urls: { spotify: "javascript:void(0)" },
		},
	};
	assert.equal(playback(data)?.cover, undefined);
	assert.equal(playback(data)?.link, "https://open.spotify.com/");
	assert.equal(playback({ ...data, device: { is_private_session: true } }), null);
	assert.deepEqual(
		devices({
			devices: [
				{ name: "Phone", id: "a" },
				{ name: "Private", id: "b", is_private_session: true },
				{ id: "c", name: "TV", is_restricted: true },
			],
		}),
		[{ id: "a", name: "Phone" }]
	);
});
test("a playback command retries once after token refresh and disconnect prevents further calls", async () => {
	const { session, calls } = mock(
		ok,
		{ ...ok, status: 401 },
		{ ...ok, data: { ...ok.data, access_token: "new" } },
		{ ...ok, status: 204 }
	);
	await session.exchange({});
	await session.player("play");
	assert.equal(calls[2].url, "https://accounts.spotify.com/api/token");
	assert.equal(calls[3].headers.Authorization, "Bearer new");
	assert.equal(calls[3].method, "PUT");
	session.clear();
	await assert.rejects(session.player());
	assert.equal(calls.length, 4);
});
test("a device starts only on an explicit request", async () => {
	const { session, calls } = mock(ok, { ...ok, status: 204 }, { ...ok, status: 204 });
	await session.exchange({});
	assert.equal(await session.player(), null);
	assert.equal(calls[1].method, "GET");
	await session.start("phone");
	assert.deepEqual(JSON.parse(calls[2].body!), { device_ids: ["phone"], play: true });
});
test("rate limit pauses requests, missing permissions reject login", async () => {
	const { session, calls } = mock(ok, { ...ok, status: 429, headers: { "retry-after": "30" } });
	await session.exchange({});
	await assert.rejects(session.player(), /30 seconds/);
	await assert.rejects(session.player());
	assert.equal(calls.length, 2);
	const denied = mock({ ...ok, data: { ...ok.data, scope: "user-read-playback-state" } });
	await assert.rejects(denied.session.exchange({}));
	assert.equal(denied.session.connected, false);
});
