# Periods, goals and computed columns

Options for declarative charts (` ```viz chart `). `compute` also works in ` ```viz table `.

```viz chart title="Notes per month"
type: bar
source: notes
x: modified
group: month
limit: 12
goal: 20
```

## `group: day | week | month | quarter | year`

`group` turns the dates in `x` into periods. The values of `x` must start with `YYYY-MM-DD` (`2026-10-18T09:00` is fine).

| group | label |
| --- | --- |
| `day` | `2026-10-18` |
| `week` | `2026-W42` (ISO week, Monday first) |
| `month` | `2026-10` |
| `quarter` | `2026-Q4` |
| `year` | `2026` |

- Without `aggregate`, the values are summed when `y` is given and the rows are counted when it is not. `aggregate: avg | min | max` work too.
- Rows are sorted by period. Periods without rows are filled in: 0 for count and sum, empty for avg, min and max. With `series`, the default skips absent periods and leaves absent cells empty.
- `limit: N` keeps the **last** N periods. With `sort` set, `limit` works as before (the first N periods of that order, including all their series).
- Rows whose `x` is not a date are left out. A warning says how many.
- The labels are plain text, so `filter`, `select` and `$shared` work with them.
- `group` does not apply to `calendar`, `map`, `graph`, `sankey` and `timeline`. With `type: kpi` it picks the period for the trend, see [`new-chart-types.md`](new-chart-types.md).

## Moving averages, running totals and missing periods

![Daily page counts of the reading log with a three-day moving average, as in example 33](media/screenshots/reading-trends.png)

```viz chart title="Daily pages and weekly average"
type: bar
source: notes
folder: Journal
x: title
y: pages
group: day
movingAverage: 7
gaps: zero
limit: 30
```

Use these options on row-based `bar`, `hbar`, `line` and `area` charts. The [reading log](../examples/33%20Reading%20trends.md) has editable data.

- `movingAverage: N` adds a dashed line per dataset on unstacked charts. N must be an integer of 2 or more. Each point averages the current and preceding N−1 values. A missing measurement breaks the line until another full window is available.
- `cumulative: true` plots a running total per dataset. A period or series cell without any observation keeps the total so far (with an explicit `gaps: break` it stays empty). An observed empty value stays empty and the next valid value continues the total. A single total shows its legend entry, which says "cumulative". Combine with `goal` for a target. If both trend options are enabled, the average follows the running totals.
- `gaps` requires `group`. Choose `zero` to supply 0 for an absent period or series cell, `break` to leave it empty or `skip` to omit periods with no observations across any series. Existing rows with missing measurements stay empty. Without `gaps`, a series that has no rows in the visible periods is not drawn, with or without trend options. Prism fills gaps within the most recent 5,000 periods; older rows are left out and a warning names the first period that is kept.
- Calculations follow the chart order after filters, aggregation and sorting, before `limit`. Use ascending dates for chronological totals: a warning appears when `sort` is descending or by another column. A `movingAverage` larger than the number of points, and `cumulative` with `aggregate: avg`, `min` or `max`, also warn. Without `group`, `limit` on a chart with `series` counts rows when no trend option is set and x labels when `movingAverage` or `cumulative` is. CSV export includes each visible period and the derived columns. Clicking a trend point uses the corresponding period and series for navigation.

## Reference lines: `lines` and `goal`

```yaml
lines:
  - { y: 30, label: Minimum, color: red }
  - { x: 2026-Q3, label: Launch }
goal: 40
```

- `y` draws a line at a value of the value axis. `x` draws a line at a label of the other axis (it must be one of the labels).
- `goal: 40` is the short form of `{ y: 40, label: Goal }` ("Ziel" in German). A label of your own overrides the default.
- `color` is a CSS color. Default: the muted text color. Lines are dashed.
- Works for `bar`, `hbar`, `line`, `area`, `scatter` and `bubble`. The value axis grows so that every line is visible. Other types report a warning.
- With `type: kpi`, `goal` is a progress bar instead.

## `compute`

New columns, calculated per row, before `filter`, `group`, `sort` and `format`:

```viz chart title="Pages per day"
type: bar
source: ^books
x: title
y: pace
compute:
  days: "days(started, finished)"
  pace: "round(pages / days, 1)"
```

- Computed columns come after the data columns. A later expression can use an earlier one.
- Operators: `+ - * / %`, unary `-`, parentheses. Numbers, `"text"` and column names. Put names with spaces or special characters in backticks.
- Functions: `round(x, digits)`, `floor(x)`, `ceil(x)`, `abs(x)`, `min(a, b, …)`, `max(a, b, …)`, `days(from, to)` (days from the first date to the second, dates as `YYYY-MM-DD`) and `today()` (the local date).
- A missing or non-numeric value gives an empty cell, as does a division by zero. `true` and `false` count as 1 and 0.
- A column that does not exist, or a syntax error, is reported as an error with the name of the computed column.
- There is no `eval`: the expression is parsed by Prism, and nothing else can run.
- A value in `compute` that is not text (`flag: 1`) is a constant.
- The same key works in tables: `compute: { total: "price * amount" }` and then `format: { total: eur }`.
