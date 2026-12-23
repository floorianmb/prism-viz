export interface CsvOptions {
	delimiter?: string;
	header?: boolean;
	typed?: boolean;
}

/** Column names for header cells: empty ones are numbered, repeated ones get a suffix. */
export function columnKeys(header: string[]): string[] {
	const seen = new Map<string, number>();
	return header.map((k, i) => {
		const base = k.trim() || `col${i + 1}`;
		const n = seen.get(base) ?? 0;
		seen.set(base, n + 1);
		return n ? `${base}_${n + 1}` : base;
	});
}

/**
 * Turns rows of cell strings into typed values (first row = header unless
 * `header: false`). `commaDecimals` also accepts "0,385" as a number.
 */
export function typedRows(filled: string[][], options: CsvOptions, commaDecimals: boolean): unknown[] {
	const header = options.header !== false;
	const body = header ? filled.slice(1) : filled;
	const width = Math.max(0, ...filled.map((r) => r.length));
	// Types are inferred per column: a column becomes numeric (or boolean) only
	// if every non-empty value is, so "911" stays a string next to "Macan".
	const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
	// German style (commaDecimals): "0,385", "1.500", "1.500,50".
	const COMMA_NUMBER = /^-?(0|[1-9]\d*),\d+$/;
	const GROUPED = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/;
	// Written placeholders for "no value" and unit signs around numbers (commaDecimals only).
	const PLACEHOLDER = /^(–|—|-|n\/a|k\.\s?a\.)$/i;
	const UNIT = /^(?:(€|\$|EUR|USD)\s*)?(.*?)(?:\s*(€|%|\$|EUR|USD))?$/;
	const blank = (v: string) => v === "" || (commaDecimals && PLACEHOLDER.test(v));
	const strip = (v: string): [string, string] => {
		if (!commaDecimals) return [v, ""];
		const m = UNIT.exec(v) as RegExpExecArray;
		return [m[2], (m[1] || m[3] || "").toUpperCase().replace("EUR", "€").replace("USD", "$")];
	};
	const germanGrouped = (nums: string[]) =>
		nums.some((v) => /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(v)) && nums.every((v) => !/\.(\d{1,2}|\d{4,})$/.test(v));
	const kinds: ("number" | "comma" | "boolean" | "string")[] = [];
	const units: Record<number, string> = {};
	for (let c = 0; c < width; c++) {
		const values = body.map((r) => (r[c] ?? "").trim()).filter((v) => !blank(v));
		const stripped = values.map(strip);
		const unitSet = new Set(stripped.map(([, u]) => u));
		const nums = stripped.map(([n]) => n);
		const oneUnit = unitSet.size === 1;
		if (options.typed === false || !values.length) kinds.push("string");
		// "1.500" next to "999" is a thousands separator in German tables, not 1.5.
		else if (oneUnit && nums.every((v) => NUMBER.test(v)) && !(commaDecimals && germanGrouped(nums))) kinds.push("number");
		else if (commaDecimals && oneUnit && nums.every((v) => NUMBER.test(v) || COMMA_NUMBER.test(v) || GROUPED.test(v))) kinds.push("comma");
		else if (values.every((v) => v === "true" || v === "false")) kinds.push("boolean");
		else kinds.push("string");
		const unit = [...unitSet][0];
		if (oneUnit && unit && kinds[c] !== "string") units[c] = unit;
	}
	const convert = (raw: string, c: number): unknown => {
		if (options.typed === false) return raw;
		const v = raw.trim();
		if (blank(v)) return null;
		switch (kinds[c]) {
			case "number":
				return Number(strip(v)[0]);
			case "comma":
				return Number(strip(v)[0].replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
			case "boolean":
				return v === "true";
			default:
				return raw;
		}
	};
	if (!header) return body.map((r) => r.map(convert));
	const keys = columnKeys(filled[0] || []);
	const out = body.map((r) => {
		const obj: Record<string, unknown> = {};
		keys.forEach((k, i) => (obj[k] = convert(r[i] ?? "", i)));
		return obj;
	}) as unknown[] & { columns?: string[] };
	out.columns = keys;
	// Units written next to the numbers ("1.500 €", "12 %"), by column.
	const unitMap: Record<string, string> = {};
	for (const [i, u] of Object.entries(units)) unitMap[keys[Number(i)]] = u;
	if (Object.keys(unitMap).length) Object.defineProperty(out, "units", { value: unitMap, enumerable: false });
	return out;
}
