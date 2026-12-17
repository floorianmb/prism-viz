import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { pollDelay, requestTimeout } from "../src/spotify/client";
import { MacPlayer, type Helper } from "../src/spotify/player";

(globalThis as unknown as { window: unknown }).window = globalThis;

// A stand-in for the osascript helper: answers every line it reads with a track.
function fakeHelper() {
	const stdin = new PassThrough();
	const stdout = new PassThrough();
	let killed = false;
	const child = Object.assign(new EventEmitter(), {
		stdin,
		stdout,
		kill() {
			killed = true;
			child.emit("exit");
		},
	});
	stdin.on("data", (chunk: Buffer) => {
		for (const _ of chunk.toString().split("\n").filter(Boolean))
			setImmediate(() => stdout.write(JSON.stringify({ state: "playing", title: "T", artist: "A", duration: 1000, position: 1 }) + "\n"));
	});
	return { child: child as unknown as Helper, killed: () => killed };
}

test("unavailable reads back off at 10, 20 and 40 s, then wait for the user", () => {
	assert.deepEqual([1, 2, 3, 4, 5].map((n) => pollDelay("unavailable", n)), [10000, 20000, 40000, Infinity, Infinity]);
	assert.equal(pollDelay("closed", 1), 10000);
	assert.equal(pollDelay("idle", 1), 10000);
	assert.equal(pollDelay("denied", 1), Infinity);
	assert.equal(pollDelay("missing", 1), Infinity);
});

test("the first read of a new helper may wait for the macOS permission prompt", () => {
	assert.ok(requestTimeout(true) >= 60000);
	assert.ok(requestTimeout(false) < requestTimeout(true));
});

test("overlapping requests share one helper and each gets its own reply", async () => {
	let opened = 0;
	const helpers: ReturnType<typeof fakeHelper>[] = [];
	const player = new MacPlayer(async () => {
		opened++;
		const h = fakeHelper();
		helpers.push(h);
		return h.child;
	});
	const replies = await Promise.all([player.request("read"), player.request("pause"), player.request("read")]);
	assert.equal(opened, 1);
	for (const r of replies) assert.equal(typeof r === "string" ? r : r.title, "T");
	player.close();
	assert.equal(helpers[0].killed(), true);
});

test("close() drops waiting requests without starting another helper", async () => {
	let opened = 0;
	const player = new MacPlayer(async () => {
		opened++;
		return fakeHelper().child;
	});
	const first = player.request("read");
	const second = player.request("next");
	player.close();
	assert.equal(await second, "unavailable");
	await first;
	assert.equal(opened <= 1, true);
	player.close();
});

test("a missing opener reports missing instead of throwing", async () => {
	const player = new MacPlayer(async () => undefined);
	assert.equal(await player.request("read"), "missing");
});
