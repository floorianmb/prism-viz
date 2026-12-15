import { test } from "node:test";
import assert from "node:assert/strict";
import { playbackCheck, message, preview, elapsed, parseTrack } from "../src/spotify/client";
import { cleanWidget } from "../src/home/model";

test("Now playing exports only layout, never permissions, history or track data", () => {
	assert.deepEqual(
		cleanWidget({
			kind: "spotify",
			client: "private",
			note: "hidden",
			access_token: "secret",
			device: "home",
			text: "hidden",
			enabled: true,
			script: "private",
		}),
		{ kind: "spotify", title: "Now playing", color: "Auto", span: 1 }
	);
});
test("local Spotify converts milliseconds, tracks time only during play and clamps progress", () => {
	const t = parseTrack(
		JSON.stringify({ title: "Song", artist: "Artist", state: "playing", position: 35, duration: 90000, uri: "spotify:track:abc" })
	);
	if (typeof t === "string") assert.fail("Expected track");
	assert.equal(t.link, "https://open.spotify.com/track/abc");
	assert.equal(t.duration, 90);
	assert.equal(elapsed(t, t.at + 5000), 40);
	assert.equal(elapsed({ ...t, state: "paused" }, t.at + 5000), 35);
	assert.equal(elapsed(t, t.at + 65000), 90);
});
test("only known statuses and Spotify links reach the UI", () => {
	for (const state of ["closed", "idle", "missing", "denied", "unavailable"])
		assert.equal(parseTrack(JSON.stringify({ state })), state);
	assert.equal(parseTrack("{}"), "unavailable");
	const t = parseTrack(JSON.stringify({ title: "Song", state: "paused", uri: "javascript:hello" }));
	if (typeof t === "string") assert.fail("Expected track");
	assert.equal(t.link, undefined);
});
test("the player accepts only known actions and one finite position per line", () => {
	for (const c of ["read", "next", "previous", "play", "pause"] as const) assert.equal(message(c), c + "\n");
	assert.equal(message("seek", 125.5), "seek 125\n");
	assert.throws(() => message("read\nplay" as "read"));
	for (const n of [undefined, NaN, Infinity, -1]) assert.throws(() => message("seek", n));
});
test("instant pause, resume and seek preserve elapsed time and artwork", () => {
	const song = { state: "playing" as const, position: 30, duration: 120, title: "Song", artist: "Artist", at: 1000, artwork: "cover" };
	const paused = preview(song, "pause", undefined, 1750);
	assert.equal(paused.state, "paused");
	assert.equal(elapsed(paused, 3500), 30.75);
	const resumed = preview(paused, "play", undefined, 4000);
	assert.equal(elapsed(resumed, 4500), 31.25);
	const moved = preview(resumed, "seek", 71, 4600);
	assert.equal(elapsed(moved, 5100), 71.5);
	assert.equal(moved.artwork, song.artwork);
	assert.equal(preview(paused, "seek", 200).position, 120);
	assert.equal(preview(song, "next"), song);
	assert.equal(song.position, 30);
});
test("Spotify artwork is optional and restricted to HTTPS CDN image paths", () => {
	const id = "ab67616d0000b2731234567890abcdef12345678";
	const url = "https://i.scdn.co/image/" + id;
	const read = (artwork: unknown) => {
		const t = parseTrack(JSON.stringify({ title: "Song", state: "playing", artwork }));
		if (typeof t === "string") assert.fail("Expected track");
		return t.artwork;
	};
	assert.equal(read(url), url);
	for (const other of [
		null,
		undefined,
		123,
		"file:///image/" + id,
		"https://i.scdn.co.example.com/image/" + id,
		"http://i.scdn.co/image/" + id,
		url + "?private=1",
		url + "/../other",
		"data:image/png;base64,abc",
	])
		assert.equal(read(other), undefined);
	assert.deepEqual(cleanWidget({ kind: "spotify", artwork: url, showArtwork: false }), {
		kind: "spotify",
		title: "Now playing",
		color: "Auto",
		span: 1,
		showArtwork: false,
	});
});

test("rapid toggles ignore early replies, even if an old click happens to match", () => {
	assert.equal(playbackCheck("paused", "playing", 0), 350);
	assert.equal(playbackCheck("paused", "paused", 0), 350);
	assert.equal(playbackCheck("paused", "playing", 185), 165);
	assert.equal(playbackCheck("paused", "playing", 380), 300);
	assert.equal(playbackCheck("paused", "paused", 680), undefined);
});
test("an unconfirmed playback change eventually defers to the actual Spotify state", () => {
	assert.equal(playbackCheck("playing", "paused", 1050), 50);
	assert.equal(playbackCheck("playing", "paused", 1100), undefined);
	assert.equal(playbackCheck("playing", "playing", 375), undefined);
});
