// Trends use the plotted order, after aggregation and before a display limit.
// An absent observation is different from a measured zero.
import type { ChartSpec } from "./chartSpec";

export type GapMode = "zero" | "break" | "skip";

export function trendOptions(spec: ChartSpec) {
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
		if (!supported || !spec.group) warn("gaps", "needs group on a row-based bar, hbar, area or line chart");
		else if (spec.gaps === "zero" || spec.gaps === "break" || spec.gaps === "skip") gaps = spec.gaps;
		else warn("gaps", "must be zero, break or skip");
	}
	return { window, cumulative, gaps, warnings };
}

function numberOf(value: unknown): number | null {
	const n = typeof value === "string" && value.trim() ? Number(value) : value;
	return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function runningTotals(values: unknown[]): (number | null)[] {
	let total = 0;
	return values.map((value) => {
		const n = numberOf(value);
		if (n === null) return null;
		total += n;
		return total;
	});
}

function movingAverage(values: unknown[], size: number): (number | null)[] {
	let sum = 0;
	let run = 0;
	return values.map((value, i) => {
		const n = numberOf(value);
		if (n === null) {
			run = sum = 0;
			return null;
		}
		if (run >= size) sum -= Number(values[i - size]);
		sum += n;
		return ++run >= size ? sum / size : null;
	});
}

export interface PlotSeries {
	label: unknown;
	data: unknown[];
	fill?: string | boolean;
}

/** Preserve the source label for click-through even when the legend describes a derived value. */
export function plotSeries(series: PlotSeries[], options: ReturnType<typeof trendOptions>, locale: string): PlotSeries[] {
	const { window, cumulative } = options;
	const de = locale.startsWith("de");
	const base = cumulative ? series.map((s) => ({
		...s, prismSource: s.label, label: `${String(s.label)} · ${de ? "kumuliert" : "cumulative"}`, data: runningTotals(s.data),
	})) : series;
	if (!window) return base;
	const overlays = base.map((s, i) => ({
		type: "line", prismAverage: true, prismSource: series[i].label,
		label: `${String(s.label)} · ${de ? "Ø" : "MA"} ${window}`,
		data: movingAverage(s.data, window),
		order: -1, fill: false, borderDash: [6, 3], borderWidth: 2.5,
		pointRadius: 2, pointHoverRadius: 4, spanGaps: false, datalabels: { display: false },
	}));
	return [...base, ...overlays];
}
