import type { ChartSpec } from "./chartSpec";
import { computeRows, dependsOn } from "./compute";
import { createEl } from "./dom";

export interface Slider {
	name: string;
	min: number;
	max: number;
	value: number;
	step?: number;
	label?: string;
}

/** One local numeric parameter for computed lines. No expression interpolation or shared state. */
export function readSlider(spec: ChartSpec): Slider | undefined {
	const s = spec.slider;
	if (s === undefined) return;
	if (!s || typeof s !== "object" || Array.isArray(s) || Object.keys(s).some(k => !["name", "min", "max", "step", "value", "label"].includes(k)))
		throw new Error("slider expects { name, min, max, value, step?, label? }");
	if (typeof s.name !== "string" || !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(s.name) || ["prototype", "constructor"].includes(s.name) ||
		(s.label !== undefined && typeof s.label !== "string")) throw new Error("slider needs an identifier and an optional text label");
	const step = s.step === undefined ? 1 : s.step;
	const ticks = (s.max - s.min) / step;
	const index = (s.value - s.min) / step;
	const onGrid = (n: number) => Number.isSafeInteger(Math.round(n)) && Math.abs(n - Math.round(n)) < 1e-7;
	if (![s.min, s.max, s.value, step].every(Number.isFinite) || step <= 0 || Math.round(ticks) < 1 || !onGrid(ticks) || !onGrid(index) || s.value < s.min || s.value > s.max)
		throw new Error("slider needs finite min < max, positive step and a value in range, with max and value on the step grid");
	if (spec.type !== "line" || spec.data !== undefined || typeof spec.x !== "string" || typeof spec.y !== "string" ||
		!spec.compute || typeof spec.compute !== "object" || Array.isArray(spec.compute) || !Object.prototype.hasOwnProperty.call(spec.compute, spec.y) ||
		spec.x === s.name || Object.prototype.hasOwnProperty.call(spec.compute, s.name))
		throw new Error("slider requires a row-based line with x and a computed y, and a separate parameter name");
	if (!dependsOn(spec.compute, spec.y, s.name)) throw new Error(`slider "${s.name}" must be used by compute for "${spec.y}"`);
	return s;
}

export function sliderRows(rows: Record<string, unknown>[], spec: ChartSpec, slider: Slider, value: number) {
	if (rows.some(row => Object.prototype.hasOwnProperty.call(row, slider.name))) throw new Error(`slider "${slider.name}" conflicts with a source column`);
	return computeRows(rows, { [slider.name]: value, ...spec.compute });
}

/** Keep controls outside the chart's fixed-height canvas parent. */
export function mountSlider(target: HTMLElement, s: Slider, locale: string, update: (value: number) => void) {
	const label = createEl("div", "toolbar");
	const input = createEl("input");
	input.type = "range";
	input.min = String(s.min);
	input.max = String(s.max);
	input.step = String(s.step ?? 1);
	input.value = String(s.value);
	input.style.cssText = "flex:1;min-width:6em;max-width:100%";
	const output = createEl("output");
	const caption = createEl("span");
	const name = s.label || s.name;
	input.setAttribute("aria-label", name);
	const fmt = new Intl.NumberFormat(locale, { maximumSignificantDigits: 15 });
	const display = () => {
		output.value = fmt.format(input.valueAsNumber);
		input.setAttribute("aria-valuetext", output.value);
	};
	display();
	caption.append(name + " = ", output);
	label.append(caption, input);
	target.before(label);
	input.addEventListener("input", () => {
		display();
		update(input.valueAsNumber);
	});
}
