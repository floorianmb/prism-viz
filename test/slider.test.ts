import { test } from "node:test";
import assert from "node:assert/strict";
import { chartConfig, specWarnings, type ChartSpec } from "../src/runtime/chartSpec";
import { readSlider, sliderRows } from "../src/runtime/slider";
import { lintNote } from "../src/lint";
import { localSpec } from "../src/liveDocument";
import { scanTables } from "../src/noteEdit";

const slider = { name: "rate", min: -2, max: 2, step: 0.5, value: 1 };
const spec: ChartSpec = { type: "line", source: "^times", x: "t", y: "d", compute: { d: "rate * t + 3" }, slider };
const table = "| t |\n| --- |\n| 0 |\n| 2 |\n\n^times\n\n";
const lint = (s: unknown) => lintNote(table + "\x60\x60\x60viz chart\n" + JSON.stringify(s) + "\n\x60\x60\x60");

test("slider reuses compute, updates from original data and survives local export", () => {
	const source = [{ t: 0 }, { t: 2 }];
	assert.deepEqual(readSlider(spec), slider);
	for (const rate of [-2, -0.5, 0, 1, 2]) {
		const rows = sliderRows(source, spec, slider, rate);
		const config = chartConfig(spec, rows) as any;
		assert.deepEqual(config.data.datasets[0].data, [3, 3 + 2 * rate]);
		assert.deepEqual(specWarnings(spec, rows), []);
		assert.equal(config.options.scales.y.title.text, "d");
		assert.equal(config.options.animation, false);
	}
	assert.deepEqual(source, [{ t: 0 }, { t: 2 }]);
	assert.equal(lint(spec).status, "ok");
	assert.deepEqual(localSpec({ ...spec }, scanTables(table))?.spec.slider, slider);
	assert.equal(readSlider({}), undefined);
});

test("invalid slider ranges and incompatible fields fail before rendering", () => {
	for (const change of [{ min: 2 }, { step: 0 }, { step: -1 }, { step: null }, { value: -3 }, { value: 1.2 }, { max: 2.3 }, { label: 42 }, { name: "d" }, { name: "__proto__" }, { extra: true }]) {
		assert.equal(lint({ ...spec, slider: { ...slider, ...change } }).status, "error", JSON.stringify(change));
	}
	assert.throws(() => readSlider({ ...spec, slider: { ...slider, max: Infinity } }));
	assert.throws(() => sliderRows([{ rate: 5 }], spec, slider, 0), /conflicts/);
	assert.equal(lint({ ...spec, compute: { d: "t + 1" } }).status, "error");
	assert.equal(lint({ ...spec, compute: { a: "rate * t", d: "a + 1" } }).status, "ok");
	assert.equal(lint({ ...spec, type: "bar" }).status, "error");
	assert.equal(lint({ ...spec, compute: { d: "rate * missing" } }).status, "error");
	assert.equal(lint({ ...spec, slider: { ...slider, min: 0, max: 0.3, step: 0.1, value: 0.1 } }).status, "ok");
});
