// Trends use the plotted order, after aggregation and before a display limit.
// An absent observation is different from a measured zero.
import type { ChartSpec } from "./chartSpec";

export type GapMode = "zero" | "break" | "skip";

/** `x` is the column on the label axis; it tells whether `sort` keeps the chart in chronological order. */
export function trendOptions(spec: ChartSpec, x?: string) {
	const warnings: string[] = [];
	const supported = !spec.data && ["bar", "hbar", "area", "line"].includes(spec.type || "bar");
	const warn = (key: string, reason: string) => warnings.push(`prism.chart: "${key}" ${reason}`);
	const types = "needs a row-based bar, hbar, area or line chart";
	let window = 0;
	let cumulative = false;
	let gaps: GapMode | undefined;
	if (spec.movingAverage !== undefined) {
		if (!supported) warn("movingAverage", types);
		else if (!Number.isSafeInteger(spec.movingAverage) || spec.movingAverage < 2) warn("movingAverage", "must be an integer of at least 2");
		else if (spec.stacked) warn("movingAverage", "requires an unstacked chart");
		else window = spec.movingAverage;
	}
	if (spec.cumulative !== undefined) {
		if (!supported) warn("cumulative", types);
		else if (typeof spec.cumulative !== "boolean") warn("cumulative", "must be true or false");
		else cumulative = spec.cumulative;
	}
	if (spec.gaps !== undefined) {
		if (!supported) warn("gaps", types);
		else if (!spec.group) warn("gaps", "needs group");
		else if (spec.gaps === "zero" || spec.gaps === "break" || spec.gaps === "skip") gaps = spec.gaps;
		else warn("gaps", "must be zero, break or skip");
	}
	// Totals and averages run along the plotted order, so sort must not shuffle the periods.
	const sort = typeof spec.sort === "string" ? spec.sort : "";
	const reordered = sort.startsWith("-") || (!!sort && x !== undefined && sort !== x);
	const how = spec.aggregate === undefined ? "" : String(spec.aggregate);
	for (const [key, active] of [["movingAverage", window > 0], ["cumulative", cumulative]] as const) {
		if (active && reordered) warn(key, `follows the order set by "sort", so sort ascending by the x column or leave sort out`);
	}
	if (cumulative && ["avg", "min", "max"].includes(how)) warn("cumulative", `adds up the ${how} of every period; use aggregate: sum or count for a running total`);
	return { window, cumulative, gaps, warnings };
}

function numberOf(value: unknown): number | null {
	const n = typeof value === "string" && value.trim() ? Number(value) : value;
	return typeof n === "number" && Number.isFinite(n) ? n : null;
}

/** `absent` marks cells without any observation; they keep the total so far, while an observed empty value stays empty. */
function runningTotals(values: unknown[], absent?: boolean[]): (number | null)[] {
	let total = 0;
	let started = false;
	return values.map((value, i) => {
		const n = numberOf(value);
		if (n === null) return absent?.[i] && started ? total : null;
		started = true;
		total += n;
		return total;
	});
}

function movingAverage(values: unknown[], size: number): (number | null)[] {
	let run = 0;
	return values.map((value, i) => {
		const n = numberOf(value);
		if (n === null) {
			run = 0;
			return null;
		}
		if (++run < size) return null;
		// Summed per window: a running sum would keep the rounding error of a large value that has left the window.
		let sum = 0;
		for (let j = i - size + 1; j <= i; j++) sum += numberOf(values[j]) as number;
		return sum / size;
	});
}

export interface PlotSeries {
	label: unknown;
	data: unknown[];
	fill?: string | boolean;
}

/**
 * Preserve the source label for click-through even when the legend describes a derived value.
 * `absent[i][j]`: series i has no observation at point j (only given when totals may carry over it).
 */
export function plotSeries(series: PlotSeries[], options: ReturnType<typeof trendOptions>, locale: string, absent?: boolean[][]): PlotSeries[] {
	const { window, cumulative } = options;
	const de = locale.startsWith("de");
	const base = cumulative ? series.map((s, i) => ({
		...s, prismSource: s.label, label: `${String(s.label)} · ${de ? "kumuliert" : "cumulative"}`, data: runningTotals(s.data, absent?.[i]),
	})) : series;
	if (!window) return base;
	const overlays = base.map((s, i) => ({
		type: "line", prismAverage: true, prismSource: series[i].label, prismColor: i,
		label: `${String(s.label)} · ${de ? "Ø" : "MA"} ${window}`,
		data: movingAverage(s.data, window),
		order: -1, fill: false, borderDash: [6, 3], borderWidth: 2.5,
		pointRadius: 2, pointHoverRadius: 4, spanGaps: false, datalabels: { display: false },
	}));
	return [...base, ...overlays];
}
