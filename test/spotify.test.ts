import { test } from "node:test";
import assert from "node:assert/strict";
import { argumentsFor, elapsed, parseTrack } from "../src/spotify/client";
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
test("all actions use the same fixed program, seek takes a finite time", () => {
	const args = argumentsFor("read");
	for (const c of ["next", "previous", "play", "pause", "seek"] as const)
		assert.deepEqual(argumentsFor(c, 5).slice(0, 5), args.slice(0, 5));
	assert.deepEqual(argumentsFor("seek", 125.5).slice(-2), ["seek", "125"]);
	for (const n of [undefined, NaN, Infinity, -1]) assert.throws(() => argumentsFor("seek", n));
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
