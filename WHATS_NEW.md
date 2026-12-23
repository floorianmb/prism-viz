# What's new in Prism 1.0.0

Your existing `viz` blocks, YAML charts and Bases views stay as they are.

## Bring your charts along

Do your notes have ` ```chart ` blocks of the Obsidian Charts plugin? Run **Prism: Convert Charts blocks**. You see every chart as Prism draws it, choose which ones to convert, and save the result as a copy or in place. Nothing changes before you confirm. [What is converted](https://github.com/floorianmb/prism-viz/blob/main/docs/coming-from-charts.md)

## Chart a table from another note

Write `source: "[[Budget#^costs]]"` in a `viz chart` or `viz table`. It follows the table while you edit the other note, and a click takes you to the row. If your series are in the rows, add `layout: rows`. [Charts from Markdown tables](https://github.com/floorianmb/prism-viz/blob/main/docs/tables.md)

## Start from a finished note

Copy a [reading year, habit heatmap, study dashboard or monthly budget](https://github.com/floorianmb/prism-viz/blob/main/docs/templates.md) and replace the sample rows with your own.

## Share with a link back

A file from **Export live document** now ends with a small “Made with Prism for Obsidian” link, so readers know what made it. A checkbox in the export dialog turns it off.

## One command for the agent skill

```bash
npx skills add floorianmb/prism-viz
```

It works in Claude Code, Codex, Cursor, OpenCode, Gemini CLI, Windsurf and Antigravity, and brings the offline linter and the render command along. Scroll down to **Install the agent skill** for all options.

Built something with Prism? Show it in [GitHub Discussions](https://github.com/floorianmb/prism-viz/discussions/categories/show-and-tell).

# What's new in Prism 0.9.5

## Start with the house icon

Open **Home → Widgets** to preview 23 widgets plus Now playing on macOS. Drag one into place or click to add it. Choose **Edit** to move cards and change the cover. **Ask agent** copies a prompt for your own widget.

Filter by **New** for Month calendar, Agenda, Countdown, Writing goal, Currently reading, On this day, Note spotlight and Music player. Start with **Community → Day planner**.

In **Widgets → Community**, choose **Reading explorer → Create note**. Open a chart menu and try **Edit in Studio**. Change the chart type, apply it or pin the saved view to Home.

Run **Prism → Export live document** to share an interactive HTML file. Use **Share as template** for an editable package. Review all included data before sharing.

## Find a setting

On Obsidian 1.13 or later, search Settings for **Prism**, **Snapshots** or **Data folders**. Open **Prism → Rendering and diagnostics** for advanced controls.

On macOS, **Now playing** controls the Spotify app that’s open on your Mac. To keep artwork requests offline, turn off **Load album covers from Spotify** in the widget editor.

## See the trend behind the daily numbers

Add `movingAverage: 3` to draw a three-day average over the bars. Hover to compare a day's page count with its recent average. Click a legend entry to hide or show that series.

```viz
# <!-- prism: chart title="Pages read · three-day average" -->
type: bar
x: Day
y: Pages
movingAverage: 3
height: 240
options:
  interaction: { mode: index, intersect: false }
rows:
  - { Day: Mon, Pages: 8 }
  - { Day: Tue, Pages: 16 }
  - { Day: Wed, Pages: 6 }
  - { Day: Thu, Pages: 21 }
  - { Day: Fri, Pages: 12 }
  - { Day: Sat, Pages: 24 }
  - { Day: Sun, Pages: 18 }
```

## Track a goal over time

`cumulative: true` adds each new value to the previous total. This reader reached 105 pages on Sunday. Set `limit: 4` to zoom in on the last four days while keeping all the pages already read.

```viz
# <!-- prism: chart title="Weekly progress" -->
type: area
x: Day
y: Pages
cumulative: true
goal: 100
height: 210
rows:
  - { Day: Mon, Pages: 8 }
  - { Day: Tue, Pages: 16 }
  - { Day: Wed, Pages: 6 }
  - { Day: Thu, Pages: 21 }
  - { Day: Fri, Pages: 12 }
  - { Day: Sat, Pages: 24 }
  - { Day: Sun, Pages: 18 }
```

Try **Prism → Insert starter → Reading trends** in a note. With `group: day`, use `gaps: zero` for days off, `gaps: break` for missing measurements or `gaps: skip` to leave out dates with no rows. The CSV export includes the plotted results.

# What's new in Prism 0.9

Prism 0.9 is about print: charts that end up in a PDF or an exported image now carry their numbers and keep their shape. Everything on this page is live, drawn by the version you just installed.

You can also send me an email at ✉️ **[florianmeyerb@gmail.com](mailto:florianmeyerb@gmail.com)** or open an issue on [GitHub](https://github.com/floorianmb/prism-viz) if you have any ideas for new features or bug fixes.

## Numbers on your charts

Set `options.plugins.datalabels` and a chart prints its values, so the numbers are still there on paper. Charts that do not ask for labels look as before.

```viz
# <!-- prism: chart title="A month of money" -->
type: pie
rows:
  - { Item: Rent, Amount: 900 }
  - { Item: Savings, Amount: 500 }
  - { Item: Food, Amount: 420 }
  - { Item: Training, Amount: 120 }
  - { Item: Books, Amount: 60 }
x: Item
y: [Amount]
options:
  plugins:
    datalabels: { display: true }
```

```yaml
options:
  plugins:
    datalabels: { display: true }   # {} also works: labels that would collide are hidden
```

## Also new

- **`type: kpi`** honours `height`: the tiles fill it and the numbers grow with it.
- **`type: graph`** keeps labels off each other and off the nodes, and `height` sets its height. Same data, same picture, as always.
- **Legends on the side** stay inside their box. `layout.padding` keeps them away from the edge; labels that do not fit are shortened with ….
- **`type: sankey`** says below the chart how many links a cycle cost.
- **A missing data folder** shows a card that names the folder and the setting, also in exports and PDFs.
- **Types drawn by Prism** show a small note while their spec has keys they ignore, and the reference lists the valid keys per type.
- **Unknown options** are reported in one message with all of them and the valid ones.
- **The warning badge** sits below a block instead of on it.

# What's new in Prism 0.8

Prism 0.8 turns more of your notes into pictures: big numbers, timelines, flows, link networks and goals, each from a few lines of YAML and no code. Everything on this page is live, drawn by the version you just installed; hover the charts. The examples follow one made-up year: training for a half marathon in Lisbon, a reading list and a monthly budget.

## Your numbers at a glance

`type: kpi` turns a column into a big number. Add a date column and a period, and each tile shows this month, the change to last month and a small trend line. A `goal` adds a progress bar.

```viz
<!-- prism: title="This month" -->
<div class="kpis"><div id="km"></div><div id="pages"></div><div id="saved"></div></div>
<style>
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}
.kpis>div,.kpis .prism-svgchart,.kpis .prism-kpi-grid,.kpis .prism-kpi-tile{height:100%;box-sizing:border-box}
</style>
<script>
// A sample journal, one row per day up to the end of this month, so the tiles always show the current month.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const now = new Date();
const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
const day = new Date(now.getFullYear(), now.getMonth() - 6, 1);
const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
const saved = [180, 210, 160, 250, 230, 240, 270];
const rows = [];
for (let i = 0; day <= end; i++, day.setDate(day.getDate() + 1)) {
  const w = Math.max(0, Math.ceil(Math.round((monday - day) / 864e5) / 7));
  const week = Math.max(8, (41 - 1.7 * w + [0, 2.5, -1.5, 3, -2.5, 1][w % 6]) * (w % 4 === 2 ? 0.65 : 1));
  const share = { 2: 0.3, 4: 0.25, 0: 0.45 }[day.getDay()] ?? 0;
  const month = day.getMonth() - now.getMonth() + 12 * (day.getFullYear() - now.getFullYear()) + 6;
  rows.push({ Date: iso(day), "Km run": Math.round(week * share * 10) / 10, "Pages read": [0, 24, 35, 12, 41, 18, 52][i % 7], Saved: day.getDate() === 1 ? saved[month] : 0 });
}
prism.chart("#km", { type: "kpi", rows, x: "Date", y: "Km run", group: "month" });
prism.chart("#pages", { type: "kpi", rows, x: "Date", y: "Pages read", group: "month" });
prism.chart("#saved", { type: "kpi", rows, x: "Date", y: "Saved", group: "month", goal: 300, format: "eur" });
</script>
```

```yaml
type: kpi
source: notes        # your daily notes with km and pages properties
folder: Journal
x: date
y: [km, pages]
group: month         # this month, change and trend
```

## Plans on a timeline

`type: timeline` draws a Gantt chart from a start and an end date: from a table, from your tasks (🛫 ⏳ 📅) or from note properties. One date makes a milestone, done items fade, and a dashed line marks today.

```viz
<!-- prism: title="Road to the Lisbon half marathon" -->
<div id="plan"></div>
<script>
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };
const rows = [
  ["Base building", -45, -18, "Training", true],
  ["Book flights", -32, null, "Trip", true],
  ["Speed work", -21, 8, "Training"],
  ["New running shoes", -6, null, "Training"],
  ["Long runs", 2, 34, "Training"],
  ["Hotel and race kit", 14, 24, "Trip"],
  ["Taper", 35, 47, "Training"],
  ["Lisbon Half Marathon", 48, null, "Race"],
  ["Recovery week", 49, 56, "Training"],
].map(([Task, from, to, Area, done]) => ({ Task, Start: at(from), End: to === null ? null : at(to), Area, done: !!done }));
prism.chart("#plan", { type: "timeline", rows, x: "Task", start: "Start", end: "End", series: "Area" });
</script>
```

```yaml
type: timeline
source: tasks        # or a table: source: ^plan
folder: Running
start: start
end: due
series: note
```

## Where the money goes

`type: sankey` shows flows: income into categories and on into the details. The width of a band is its amount; hover one to follow it.

```viz
# <!-- prism: chart title="A month of money" -->
type: sankey
y: amount
height: 380
rows:
  - { from: Salary, to: Budget, amount: 3800 }
  - { from: Side gig, to: Budget, amount: 600 }
  - { from: Budget, to: Home, amount: 1450 }
  - { from: Budget, to: Food, amount: 620 }
  - { from: Budget, to: Getting around, amount: 230 }
  - { from: Budget, to: Fun, amount: 700 }
  - { from: Budget, to: Savings, amount: 1400 }
  - { from: Home, to: Rent, amount: 1150 }
  - { from: Home, to: Energy and internet, amount: 300 }
  - { from: Food, to: Groceries, amount: 440 }
  - { from: Food, to: Eating out, amount: 180 }
  - { from: Savings, to: Emergency fund, amount: 600 }
  - { from: Savings, to: Lisbon trip, amount: 400 }
  - { from: Savings, to: Index fund, amount: 400 }
```

```yaml
type: sankey
source: ^budget      # a table: from, to, amount
y: amount
```

## How your notes connect

`source: links` gives one row per link between your notes, and `type: graph` draws them as a network. Bigger dots have more links, colors are folders, hollow dots are notes you have linked but not written yet. Hover a dot to see its neighbors; in your vault a click opens the note.

```viz
# <!-- prism: chart title="A few notes and their links" -->
type: graph
rows:
  - { from: Half marathon, fromPath: Running/Half marathon.md, to: Training plan, toPath: Running/Training plan.md }
  - { from: Half marathon, fromPath: Running/Half marathon.md, to: Running shoes, toPath: Running/Running shoes.md }
  - { from: Half marathon, fromPath: Running/Half marathon.md, to: Lisbon trip, toPath: Travel/Lisbon trip.md }
  - { from: Half marathon, fromPath: Running/Half marathon.md, to: Marathon 2027 }
  - { from: Training plan, fromPath: Running/Training plan.md, to: Long run log, toPath: Running/Long run log.md }
  - { from: Training plan, fromPath: Running/Training plan.md, to: Atomic Habits, toPath: Reading/Atomic Habits.md }
  - { from: Long run log, fromPath: Running/Long run log.md, to: Running shoes, toPath: Running/Running shoes.md }
  - { from: Reading list, fromPath: Reading/Reading list.md, to: Born to Run, toPath: Reading/Born to Run.md }
  - { from: Reading list, fromPath: Reading/Reading list.md, to: Atomic Habits, toPath: Reading/Atomic Habits.md }
  - { from: Reading list, fromPath: Reading/Reading list.md, to: Deep Work, toPath: Reading/Deep Work.md }
  - { from: Reading list, fromPath: Reading/Reading list.md, to: Project Hail Mary, toPath: Reading/Project Hail Mary.md }
  - { from: Born to Run, fromPath: Reading/Born to Run.md, to: Half marathon, toPath: Running/Half marathon.md }
  - { from: Budget 2026, fromPath: Money/Budget 2026.md, to: Savings, toPath: Money/Savings.md }
  - { from: Budget 2026, fromPath: Money/Budget 2026.md, to: Running shoes, toPath: Running/Running shoes.md }
  - { from: Savings, fromPath: Money/Savings.md, to: Lisbon trip, toPath: Travel/Lisbon trip.md }
  - { from: Lisbon trip, fromPath: Travel/Lisbon trip.md, to: Packing list, toPath: Travel/Packing list.md }
  - { from: Lisbon trip, fromPath: Travel/Lisbon trip.md, to: Flights, toPath: Travel/Flights.md }
  - { from: Lisbon trip, fromPath: Travel/Lisbon trip.md, to: Restaurants to try }
```

```yaml
type: graph
source: links
folder: Running      # leave it out for the whole vault
```

## Weeks, months and goals

`group: week` adds up dated rows per period (also `day`, `month`, `quarter`, `year`), so a daily log becomes kilometers per week, empty weeks included. `goal: 30` draws the target into the chart.

```viz
<!-- prism: chart title="Kilometers per week" -->
<div id="c"></div>
<script>
// The same sample journal as the tiles above: the last twelve weeks, up to the end of this week.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const now = new Date();
const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * 11);
const end = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
const rows = [];
for (; day <= end; day.setDate(day.getDate() + 1)) {
  const w = Math.max(0, Math.ceil(Math.round((monday - day) / 864e5) / 7));
  const week = Math.max(8, (41 - 1.7 * w + [0, 2.5, -1.5, 3, -2.5, 1][w % 6]) * (w % 4 === 2 ? 0.65 : 1));
  const share = { 2: 0.3, 4: 0.25, 0: 0.45 }[day.getDay()] ?? 0;
  if (share) rows.push({ Date: iso(day), Km: Math.round(week * share * 10) / 10 });
}
// Draw after the first layout, so Chart.js sees the width of the block.
requestAnimationFrame(() => prism.chart("#c", {
  type: "bar", rows, x: "Date", y: "Km", group: "week", goal: 30, height: 260,
  options: { scales: { x: { grid: { display: false }, ticks: { callback(v) { return this.getLabelForValue(v).slice(5); } } } } },
}));
</script>
```

```yaml
type: bar
source: notes
folder: Journal
x: date
y: km
group: week
goal: 30             # or lines: [{ y: 30, label: Minimum }]
```

## And a few smaller things

**Computed columns.** `compute` adds a column from a formula, in charts and tables: pages per day from the pages and two dates, for example.

```viz
# <!-- prism: table title="Reading pace" -->
rows:
  - { Book: Born to Run, Pages: 287, Started: "2026-07-02", Finished: "2026-07-11" }
  - { Book: Atomic Habits, Pages: 320, Started: "2026-07-14", Finished: "2026-07-30" }
  - { Book: Project Hail Mary, Pages: 476, Started: "2026-08-03", Finished: "2026-08-15" }
  - { Book: Deep Work, Pages: 296, Started: "2026-08-20", Finished: "2026-09-12" }
compute:
  Days: "days(Started, Finished)"
  Pages per day: "round(Pages / Days, 1)"
columns: [Book, Pages, Days, { key: Pages per day, format: number, digits: 1 }]
sort: -Pages per day
```

```yaml
compute:
  Days: "days(Started, Finished)"
  Pages per day: "round(Pages / Days, 1)"
```

**Click to source.** A click on a bar, slice or day opens what is behind it: the row of the table in your note lights up, or the note (or task) opens. Charts with `select` keep filtering instead.

**Calendar and map in Bases.** The *Prism chart* view of a base now has the chart types *Calendar* and *Map*: your notes on the days of a date property, or regions colored from a GeoJSON file.

**Check blocks without Obsidian.** `--lint` finds YAML errors, unknown keys and missing columns in a second, before your agent renders the note:

```bash
node .obsidian/plugins/prism-viz/scripts/prism-render.mjs --lint "My note.md"
```

## Try it

The example vault has one note per feature: [notes 22 to 31](https://github.com/floorianmb/prism-viz/tree/main/examples). Update the agent skill below so your agent knows the new keys, and find every detail in the changelog further down.
