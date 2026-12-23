import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const repoRoot = process.cwd();
const renderScript = path.join(repoRoot, "scripts", "prism-render.mjs");

function makeTempVault() {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prism-cli-test-"));
	fs.mkdirSync(path.join(dir, ".obsidian", "plugins", "prism-viz"), { recursive: true });
	fs.mkdirSync(path.join(dir, "Projects"), { recursive: true });
	fs.writeFileSync(
		path.join(dir, "Projects", "Good.md"),
		[
			"| Month | Value |",
			"| ----- | ----: |",
			"| Jan   |    10 |",
			"| Feb   |    20 |",
			"^nums",
			"",
			"```viz chart",
			"type: bar",
			"source: ^nums",
			"x: Month",
			"```",
			"",
		].join("\n")
	);
	fs.writeFileSync(
		path.join(dir, "Projects", "Bad.md"),
		["```viz chart", "type: bar", "source: ^missing", "x: Month", "```", ""].join("\n")
	);
	return dir;
}

test("prism-render --lint resolves vault via --vault from outside the vault", () => {
	const vault = makeTempVault();
	try {
		const res = spawnSync(process.execPath, [renderScript, "--lint", "--vault", vault, "Projects/Good.md"], {
			cwd: os.tmpdir(),
			encoding: "utf8",
		});
		assert.equal(res.status, 0, res.stderr);
		const json = JSON.parse(res.stdout);
		assert.equal(json.status, "ok");
		assert.equal(json.notePath, "Projects/Good.md");
	} finally {
		fs.rmSync(vault, { recursive: true, force: true });
	}
});

test("prism-render --lint auto-detects vault from nested cwd", () => {
	const vault = makeTempVault();
	try {
		const res = spawnSync(process.execPath, [renderScript, "--lint", "Good.md"], {
			cwd: path.join(vault, "Projects"),
			encoding: "utf8",
		});
		assert.equal(res.status, 0, res.stderr);
		const json = JSON.parse(res.stdout);
		assert.equal(json.status, "ok");
		assert.equal(json.notePath, "Projects/Good.md");
	} finally {
		fs.rmSync(vault, { recursive: true, force: true });
	}
});

test("prism-render --lint auto-detects vault from absolute note path and reports errors with line numbers", () => {
	const vault = makeTempVault();
	try {
		const res = spawnSync(process.execPath, [renderScript, "--lint", path.join(vault, "Projects", "Bad.md")], {
			cwd: os.tmpdir(),
			encoding: "utf8",
		});
		assert.equal(res.status, 1, res.stderr);
		const json = JSON.parse(res.stdout);
		assert.equal(json.status, "error");
		assert.equal(json.notePath, "Projects/Bad.md");
		assert.ok(json.blocks[0].errors.length > 0);
	} finally {
		fs.rmSync(vault, { recursive: true, force: true });
	}
});
