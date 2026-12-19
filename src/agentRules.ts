// Content of PRISM.md, the reference for AI agents ("Prism: Generate agent rules").

import { LIBRARIES } from "./libs";
import { PRISM_VERSION } from "./protocol";

export const RULES_MARKER = "<!-- prism:agent-rules -->";

// "§" stands for a backtick (the text lives in a template literal).
const TEXT = String.raw`
# Prism – visualizations in notes (reference for agents)

@@MARKER@@
Prism (Obsidian plugin §prism-viz§, v@@VERSION@@) renders HTML/SVG/CSS/JS from §viz§ code blocks inline in notes: sandboxed, offline, themed, auto-sized. Regenerate this file with the command "Prism: Generate agent rules".

## Home gallery and interactive note packages

When asked for a Home widget or a reusable template, create a UTF-8 §.prism.json§ file in the vault (max 512 KiB). Do not modify plugin settings. The reader reviews the file in Home → Widgets → Community before importing. A prompt from Ask agent or Remix includes a working sample.

- Dashboard schema: §{"format":"prism-home/1","title":"Study","palette":"Indigo","widgets":[{"kind":"timer","title":"Deep work","target":25,"span":1,"color":"Jade"}]}§. Use 1–36 widgets, span 1–3, titles up to 80 chars. Palettes: Indigo, Evergreen, Apricot, Obsidian. Colors: Auto, Iris, Jade, Amber, Rose, Sky.
- Kinds: §tasks recent activity pins capture daily timer counter habit scratch quote clock chart linked custom calendar agenda countdown writing book memory spotlight audio spotify§. Vault widgets accept an existing vault-relative §folder§. Use §text§ for quote, pins (one Markdown path per line), chart (one label,value pair per line), §property§ for numeric frontmatter, §target§ for timer minutes (1–180) or counter (1–100000). Countdown takes §date§ (YYYY-MM-DD). Calendar and writing use YYYY-MM-DD.md in §folder§ or the root. Writing and spotlight can pin a §note§ (Markdown path). Use §target§ for agenda (1–365 days ahead), writing (words) and book (pages), §text§ for book title. Audio plays local files only. Spotify is a macOS-only card for the running desktop player, with no account fields or scripted controls. Linked takes §note§ (vault path), §block§ (1-based viz order), optional §anchor§ (fence id).
- New interactions use §kind: custom§, §html§ (up to 120000 characters) and §height§ (pixels, up to 900). Inline CSS and JS only. No Prism API, imports, network, navigation, vault access or persistent storage. Use the built-in §.stack§, §.row§, §.grid§, §.label§, §.muted§, §.kpi§, §button.primary§, progress and standard inputs. Inherit typography, background and colors. Use §var(--accent)§, §var(--text-normal)§ and §var(--text-muted)§. Avoid a second card, heading or global reset. Fit widths down to 240 px. Include keyboard-accessible controls. Layout changes reload the sandbox.
- Prefer editable custom settings. Add §"controls":{"goal":{"label":"Daily goal","value":8}}§ to the widget, up to 12 fields. A string, finite number or boolean renders as text input, number input or toggle. Each field key starts with a letter and uses up to 40 letters, digits, underscores or hyphens. Use §window.prismWidget.goal§ or §<span data-prism-text="goal"></span>§. Use textContent for user text. All settings travel in exported packages. Never include secrets.
- Editable note schema: §{"format":"prism-note/1","title":"Weekly","views":[{"kind":"chart","spec":{"type":"bar","x":"Day","y":"Pages","rows":[{"Day":"Mon","Pages":12}]}}]}§. Use a title of up to 120 characters and 1–12 declarative chart/table views with inline §rows§ (charts may use §data.datasets§ instead). §source§, §geo§ and §type: map§ are rejected; use no external files. Link views with select and $shared filters. Preview via Export live document. Templates include all inline data. Never include secrets.

## Syntax

For table-backed requests, emit the first complete §viz chart§ or §viz table§ fence before prose so a streaming host can use it immediately. Prefer concise YAML with explicit source and fields. Omit defaults and repeated headings. Use §options: { plugins: { datalabels: { display: true, font: { size: 12 } } } }§ for exact values above sparse bars. Prism handles single-series legends, label padding and sorting controls. For a searchable table always set §search: true§, including on filtered views (automatic search only appears above eight rows). For linked views use §select§ and §$shared§. Keep custom HTML/SVG/JS for behavior the specs cannot express, such as dragging points. For SVG dragging set §touch-action: none§ on the interactive root §<svg>§ itself so the browser does not cancel the drag to scroll. Keep normal scrolling outside that surface. Include a visible interaction hint and a keyboard alternative.

§§§§
§§§viz [library keywords] [height=420] [title="Caption"] [id=name] [raw] [eager] [notoolbar] [source]
<div class="card">HTML fragment or a full <!doctype html> document</div>
<script>/* plain JS, runs in the block */</script>
§§§
§§§§

- Body: HTML fragment (preferred) or a complete document. §<style>§ and §<script>§ inline. No ES module imports from URLs.
- Library keywords (bundled, offline, loaded before your scripts):
@@LIBS@@
- §height=N§ fixes the height in px; default is auto-height. §title="…"§ shows a caption. §id=name§ pins §prism.state§ to the block (key §<note path>#<name>§). Without it, state is keyed by note path + block position and Prism moves it along when blocks above are inserted, removed or edited; identical blocks or several changes in one save can still mix it up, so always set §id=§ when a block uses §prism.state§. §raw§ disables the default stylesheet. §eager§ renders without waiting for the block to scroll into view (avoid it: it disables lazy rendering for that block). §source§ shows the source below the rendering.
- Plain Mermaid: §§§viz mermaid§ with Mermaid text as body (no HTML) renders the diagram directly. Node labels may contain wiki links – §A["[[Note name]]"]§ or §A["[[Note name|Shown text]]"]§ (quoted; §A[[…]]§ unquoted is Mermaid's subroutine shape): the label shows the text and clicking the node opens the note.
- Data table: §§§viz table§ with a YAML/JSON spec renders a searchable, sortable table – §source§ (§^block-id§, §table:<heading>§, §notes§, §tasks§ or a data file path) or §rows§, optional §columns§ (keys or §{ key, label, format, digits }§), §format: { col: eur }§, §sort: -col§, §filter§, §pageSize§ (25), §search§, §title§. Formats: §text§, §number§, §integer§, §percent§, §eur§, §usd§, §date§, §link§, §badge§; guessed from column names and values (§source§/URLs → link, §confidence§/§status§ → colored badge, years stay plain). Numbers use Obsidian's language. Sort order and search text persist.
- Plain LaTeX: §§§viz math§ (alias of §katex§) with LaTeX as body renders one display formula; a body containing §$…$§ / §$$…$$§ is text with formulas (blank line = new paragraph). Chemistry via §\ce{…}§ (mhchem).
- Declarative chart: §§§viz chart§ with a YAML/JSON object as body instead of HTML draws a Chart.js chart without any code:

§§§§
§§§viz chart title="Umsatz je Quartal"
type: bar            # bar | hbar | line | area | pie | doughnut | scatter | radar | polarArea | bubble | calendar | map | kpi | timeline | graph | sankey
source: ^quartale    # "^block-id" / "table:<heading>" / "#0" = Markdown table of this note, "notes", "tasks", a data file path, or rows: [...]
x: Quartal           # label column (default: first column)
y: [Basis, Ziel]     # value columns (default: all numeric columns)
series: model_line   # optional: long format, one dataset per value of this column (values from the first y column)
filter: { year: 2024 }   # optional; sort: -Ziel, limit: 10, stacked: true, height: 300, options: {Chart.js options}
group: month         # optional: dates in x -> day | week | month | quarter | year
goal: 40000          # optional: goal line (kpi: progress bar); lines: [{ y: 30, label: "Minimum" }]
compute: { Marge: "Gewinn / Umsatz" }   # optional: new columns per row
§§§
§§§§

  Charts over the frontmatter of many notes need no code either: §source: notes§ gives one row per note (§title§ first, then every frontmatter property, then §folder§, §path§, §modified§ as the local date YYYY-MM-DD and §tags§ as a list), narrowed with §folder: Daily§ and/or §tag: project§. §aggregate: count | sum | avg | min | max§ groups the rows by §x§ (and §series§); §count§ gives a §count§ column (sortable: §sort: -count§), the others reduce the §y§ columns. List values such as §tags§ count once per item, and §filter: { tags: project }§ matches notes whose list contains the value. Examples: mood over time §{ type: line, source: notes, folder: Daily, x: title, y: mood, sort: title }§; notes per status §{ type: doughnut, source: notes, tag: project, x: status, aggregate: count }§. The same works in §§§viz table§.

  Tasks across notes need no code either: §source: tasks§ gives one row per task of the notes (narrowed with §folder§ / §tag§ like §source: notes§) with the columns §text§, §done§ (true/false), §status§ (checkbox character), §due§, §scheduled§, §start§, §doneDate§ (YYYY-MM-DD or §null§), §priority§ (§highest§ … §lowest§ or §null§), §tags§, §note§ (title of the note), §path§, §folder§ and §line§. Examples: open tasks per note §{ type: hbar, source: tasks, folder: Projects, filter: { done: false }, x: note, aggregate: count, sort: -count }§; tasks done per day §{ type: calendar, source: tasks, filter: { done: true }, x: doneDate }§.

  Links between notes: §source: links§ gives one row per distinct link of a note (narrowed with §folder§ / §tag§ of the note that contains the link) with the columns §from§ and §to§ (note titles; for a link to a missing note the link text), §fromPath§, §toPath§ (§null§ for a missing note), §folder§ and §tags§ (of the linking note). Links to attachments (images, PDFs, …) are left out, like in Obsidian's graph. Example: notes with most outgoing links §{ type: hbar, source: links, x: from, aggregate: count, sort: -count, limit: 10 }§. Use it with §type: graph§ or §type: sankey§.

  §type: calendar§ draws one cell per day of each year (like a contribution graph, Monday first, at most the last 10 years): §x§ is the date column (YYYY-MM-DD at the start of the value; default: the first column, which is the note title with §source: notes§ – fits daily notes named §2026-10-18§), the value is the number of rows per day, or with §y§ the sum (§aggregate: avg | min | max§ to change it; booleans count as 1/0, so §y: sport§ marks days with §sport: true§). Five shades of the first palette color from low to high; days without a value stay grey. With a §path§ column (§source: notes§ / §tasks§) a click on a day opens its note and hovering shows the page preview. Example: §{ type: calendar, source: notes, folder: Journal, y: mood }§.

  §type: map§ colors the regions of a GeoJSON file: §geo: data/europe.geojson§ (a data file, so its folder must be one of the data folders; Polygon and MultiPolygon features), §x§ = the column with region names or codes, §y§ = the value (default: rows per region). The feature property that matches §x§ is found automatically (the one with the most matches); set §geoKey: ISO_A2§ to choose it. x values without a region are reported as a warning. Prism does not ship map data: use a GeoJSON file from the vault. Web Mercator projection, sized to the note column. While the folder of a data file is not one of the data folders, the map (like any chart or table that reads a data file) shows a card that names the folder instead, and the block reports a warning.

  Periods: §group: day | week | month | quarter | year§ groups the dates in §x§ into periods. Labels sort as text: §2026-10-18§, §2026-W42§ (ISO week), §2026-10§, §2026-Q4§, §2026§. Without §aggregate§ the values are summed (§y§ given) or the rows counted (no §y§); the other aggregates work too. Periods without rows are filled in (0 for count and sum, empty for avg/min/max) except with §series§. Rows are sorted by period unless §sort§ is set; §limit: N§ then keeps the last N periods. Rows whose §x§ is no date are left out and reported as a warning. Not for calendar, map, graph, sankey, timeline. Example: notes per month §{ type: bar, source: notes, x: modified, group: month, limit: 12 }§.

  Trends on row-based bar, hbar, area and line charts (other types report a warning and ignore them): §movingAverage: 7§ adds a dashed trailing average per series (integer ≥2, unstacked, consecutive numeric values; a warning appears when it exceeds the number of points). §cumulative: true§ shows running totals; without §gaps§ a period or series cell with no observation keeps the total, an observed empty value stays empty. If combined, the average follows the totals. Calculations use display order before §limit§, so do not combine them with §sort§ unless it is ascending by §x§ (warning). With §group§, §gaps: zero§ fills absent periods and missing series cells with zero, §gaps: break§ leaves them empty (also in totals) and §gaps: skip§ omits periods without rows. A break resets the average. Gaps are filled for the latest 5,000 periods only; older rows are left out with a warning. Without §gaps§ a series without rows in the visible periods is not drawn. Example: §{ type: bar, source: notes, folder: Daily, x: title, y: pages, group: day, gaps: zero, movingAverage: 7, limit: 30 }§.

  Reference lines: §lines: [{ y: 30, label: "Minimum", color: "red" }, { x: "2026-Q3", label: "Launch" }]§ draws a line at a value (§y§) or at a label of the x axis (§x§), §goal: 40§ is shorthand for one §y§ line labeled "Goal" ("Ziel" in German). For bar, hbar, line, area, scatter, bubble. The value axis grows to include the lines. §color§ is optional (a CSS color such as §red§ or §#c0392b§; default: the muted text color).

  §compute§ adds columns calculated per row, in charts and in §§§viz table§: §compute: { pace: "round(pages / days, 1)", late: "days(due, today())" }§. Computed columns come after the data columns and can be used by §x§, §y§, §sort§, §filter§, §format§ and by later computed columns. Expression: numbers, "text", column names (names with spaces or special characters in backticks, written as §Total price§ between two backticks), §+ - * / %§, unary minus, parentheses; functions §round(x, digits?)§, §floor§, §ceil§, §abs§, §min(…)§, §max(…)§, §days(from, to)§ (days from the first date to the second, dates as YYYY-MM-DD; negative when the second is earlier) and §today()§ (local date). Missing or non-numeric values and division by zero give an empty cell. Booleans are 1/0. A column that does not exist or a syntax error is reported as an error. No eval: nothing else is allowed.

  For a computed line varied by one numeric parameter, use a §slider§ inside the chart spec. Example for a table of evenly spaced times:

§§§§
§§§viz chart title="Distance over time"
type: line
source: ^times
x: seconds
y: metres
compute: { metres: "speed * seconds" }
slider: { name: speed, label: Speed (m/s), min: 0, max: 10, step: 0.5, value: 2 }
§§§
§§§§

  Use a fresh identifier (ASCII letter, then letters, digits or underscores), a finite range and an initial value on its step grid (step defaults to 1). §label§ is optional. Use one x column and one computed y column. The keyboard slider, localized current value, axis titles from column names, points and instant redraw come built in. The value is local to this chart and resets on reload. Use §options: { scales: { y: { suggestedMin: 0, suggestedMax: 100 } } }§ with bounds derived from the full range when comparing slopes. Line labels are evenly spaced by default. Use a linear x axis for uneven numeric samples. For multiple controls, persistent or shared parameters or custom interactions use HTML.

  §type: kpi§ shows big-number tiles, one per §y§ column (or one tile "Count" without §y§). The value is §aggregate§ of all rows (default: sum with §y§, count without). With §x§ (a date column) and §group§ the tile shows the current period (the last one, extended to today), the change to the previous period (percent, or the difference when the previous value is 0) and a sparkline of up to 24 periods. §goal: N§ adds a progress bar (percent of the goal). §format: eur | usd | percent | integer | number§ (or §{ column: kind }§) and §digits: N§ format the numbers. §height: N§ makes the tiles fill that height and the numbers grow with it. Example: §{ type: kpi, source: ^umsatz, x: date, y: [Umsatz, Gewinn], group: month, format: eur, goal: 50000 }§. Not combined with §select§, §lines§, §series§.

  §type: timeline§ draws a Gantt chart: one row per task or note, a bar from start to end (the end day included), a diamond (milestone) when only one date is known or the end lies before the start. §x§ = label (default: §text§, else §title§, else the first column), §start§ = start date column (default: §start§, §scheduled§, §date§), §end§ = end date column (default: §end§, §due§). §series§ colors the bars by that column and adds a legend. Rows with §done: true§ are faded, a dashed line marks today, rows without a date are left out (a note says how many). Sorted by start; §sort§ overrides it. At most 200 rows (a note says how many more); §limit§ sets the maximum. A click opens the note of the row (with §path§) or jumps to its table row. Example: §{ type: timeline, source: tasks, folder: Projects, filter: { done: false }, x: text, start: scheduled, end: due }§.

  §type: graph§ draws a network of notes: §source: links§ (default columns §from§ / §to§; §from:§ / §to:§ name other columns, with a §<column>Path§ column for the note path). Own deterministic force layout (same data, same picture). Node size = number of linked notes, color = top-level folder of the note, notes that do not exist are hollow. Labels for the 30 biggest nodes (all of them up to 40 nodes); they never overlap each other or a node: a crowded label moves to a free spot (with a dashed line if it ends up far from its node) and the chart grows when it needs the room. §height§ sets the height. §limit§ = maximum nodes (default 150, at most 500, the most connected ones stay; a note says how many are left out). Hover highlights a node and its neighbors; a click opens the note, or with §select: key§ sets §prism.shared[key]§ to the node name. Example: §{ type: graph, source: links, folder: Projects, limit: 80 }§.

  §type: sankey§ draws flows between named nodes (budget, funnel, energy): §from§ and §to§ name the columns (default §from§ / §to§), §y§ = the flow size (default: rows per pair, so two rows from A to B give 2). Same pairs are summed; zero, negative and self-links are skipped. A link that closes a cycle is dropped, listed in a warning and counted below the chart ("2 links omitted (cycle)"). Hover highlights a flow with its source and target; §select: key§ works on nodes. §height§ overrides the computed height. Example: §{ type: sankey, y: amount, rows: [{ from: Salary, to: Rent, amount: 900 }, { from: Salary, to: Savings, amount: 300 }] }§.

  Click to source: a chart without §select§ opens what is behind the clicked bar, segment, day, region or row: for tables of this note (§source: ^id§ / §table:…§) the note scrolls to the table row and highlights it (the cursor does not move), for §source: notes§ / §links§ the note opens, for §source: tasks§ the note opens at the task's line. Scatter and bubble points are not clickable. A spec that sets §options.onClick§ keeps its own handler.

  Cross-filter (dashboards without code): §select: genre§ on a chart makes its labels clickable – a click on a bar, segment, day or region sets §prism.shared.genre§ to that x value, a second click clears it, and the other labels fade. In any chart or table of the same note, §filter: { genre: $shared.genre }§ keeps only the rows with that value; while nothing is selected the condition is ignored and all rows show. The selection is stored with the note like other §prism.shared§ values. Keyboard: the chart is one tab stop, arrow keys move, Enter selects. A calendar writes the day as YYYY-MM-DD: filter on a column with plain dates, not timestamps.

  Data labels print the values on a Chart.js chart (bar, line, pie, …), for print and PDF: §options: { plugins: { datalabels: { display: true, color: "#20242D" } } }§. Off unless §options.plugins.datalabels§ is set (§datalabels: true§ or §{}§ is enough). Defaults: §display: auto§ (labels that would collide are hidden; §true§ shows all), §font.size: 9§, §anchor: end§, §align: end§, §clamp: true§, numbers in the language of the app, theme color, and room for them (§layout.padding: 20§, on §pie§ and §doughnut§ also §radius: 85%§, on §polarArea§ §scales.r.grace: 15%§); the spec's own values win. Any option of chartjs-plugin-datalabels works. In a §chart§ HTML block §new Chart(…)§ needs §display: true§.

  Legend next to the chart: §options: { layout: { padding: { right: 24 } }, plugins: { legend: { position: right } } }§ keeps 24 px between the legend and the edge. §plugins.legend.maxWidth§ limits its width. A side legend always stays inside its box: labels that do not fit are shortened with …. Chart.js starts a second column when the entries do not fit the height, so a higher §height§ gives one column.

  Keys per type. Every type takes §type§, §source§, §folder§, §tag§, §rows§, §x§, §y§, §filter§, §select§, §aggregate§, §sort§, §limit§, §title§ and §compute§ (kpi: no §select§). Ignored keys give a warning; §options§, §series§, §stacked§ and §data§ on a type drawn by Prism also print a small note in the block ("options ignored for calendar").

  | Type | Also valid | Ignored |
  | --- | --- | --- |
  | §bar§, §hbar§, §line§, §area§ | §slider§ (line only), §series§, §stacked§, §height§, §options§, §data§, §group§, §lines§, §goal§, §movingAverage§, §cumulative§, §gaps§ | |
  | §scatter§, §bubble§ | §series§, §stacked§, §height§, §options§, §data§, §group§, §lines§, §goal§ | |
  | §pie§, §doughnut§, §radar§, §polarArea§ | §series§, §height§, §options§, §data§, §group§ | §stacked§, §lines§, §goal§ |
  | §calendar§ | | §series§, §stacked§, §height§, §options§, §data§, §group§, §lines§, §goal§ |
  | §map§ | §geo§, §geoKey§ | §series§, §stacked§, §height§, §options§, §data§, §group§, §lines§, §goal§ |
  | §kpi§ | §group§, §goal§, §format§, §digits§, §height§ | §series§, §stacked§, §options§, §data§, §lines§ |
  | §timeline§ | §start§, §end§, §series§ | §stacked§, §height§, §options§, §data§, §group§, §lines§, §goal§ |
  | §graph§ | §from§, §to§, §height§ | §series§, §stacked§, §options§, §data§, §group§, §lines§, §goal§ |
  | §sankey§ | §from§, §to§, §height§ | §series§, §stacked§, §options§, §data§, §group§, §lines§, §goal§ |

  The chart redraws when the table, data file, (with §source: notes§ / §tasks§) any note, or a §prism.shared§ key it uses changes. Unknown keys and missing columns are reported as warnings. The same spec works in HTML blocks: §await prism.chart("#el", spec)§ (returns the Chart.js instance; for the SVG types §calendar§, §map§, §kpi§, §timeline§, §graph§ and §sankey§ the container element, which must not be a canvas). Readers can save the numbers of a declarative chart or table with the block menu → *Export CSV* (the rows the chart or table shows, in their language's number format).
- Web page: §§§viz web height=600§ with a URL as body (or YAML §url: https://…§, optional §mode: auto | webview | iframe§, §theme: light | dark§ – default §light§, Obsidian's dark mode is not passed on) shows a website inline with back/forward/reload and "open in browser". Desktop uses a full browser view (works for sites that refuse to be framed), mobile an iframe. Needs the user setting Online access → Web pages; otherwise the block shows how to enable it. Command-line renders show a placeholder card instead of the page.
- Page monitor: §§§viz monitor§ (empty body) shows two live numbers for the page it is on (the blocks in the same tab): RAM in MB and CPU in % of the whole machine (all cores), updated every second while visible. Blocks share Obsidian's process, so their CPU is the main-thread time of their scripts and their RAM the canvas/WebGL/image buffers; §§§viz web§ blocks run in their own process and are measured exactly. Use it when the user asks how heavy a note is. Per-block figures: §prism.perf.watch§.
- HTML files: §![[file.html]]§ embeds a vault HTML file with the same renderer; options go into §<meta name="prism" content="chart height=400">§ or §<!-- prism: chart height=400 -->§, or the embed alias §![[file.html|height=400]]§.

## Sandbox and limits

- §sandbox="allow-scripts"§, opaque origin. No access to Obsidian, the vault, cookies or the host DOM.
- CSP: §default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:§. Network (fetch, CDN scripts, remote images, web fonts) is blocked unless the user allowlists a domain in the settings. Inline data, use the bundled libraries, embed images as §data:§ URIs.
- Online access (Settings → Prism → Online access; both switches are off by default and only the user turns them on – never ask to enable them as a workaround): **API requests** enables §prism.http§ (requests sent by Obsidian, no CORS, 60 per minute and 4 at a time per block, 30 s timeout, 10 MB response limit). By default the reader must click "Run requests" below the block before its requests are sent (once per host and render; a request to a new host asks again). §prism.online§ tells the block what is allowed – see "Live data from web APIs" below. **Web pages** allows §<iframe src="https://…">§ inside blocks and §§§viz web§ blocks. Iframes inside blocks show pages in light mode (set §style="color-scheme:dark"§ on the iframe for dark) and inherit the block sandbox (no cookies or storage, many sites refuse to be framed); use §§§viz web§ to show whole websites. Never put API keys or passwords in a block unless the user asks for it – they would be stored in plain text in the note. When a feature is off, calls reject with a message that says so; show it in the block.
- §alert§ → toast; §confirm§ → false; §prompt§ → null. §localStorage§ works but is persisted through §prism.state§. Forms do not submit; §submit§ events are still dispatched, so call §event.preventDefault()§ and handle them in JS.
- Loops in inline scripts are guarded: a loop that blocks the thread for more than 2 s is stopped with an error (blocks share Obsidian's main thread). Split long work with §setTimeout§/§requestAnimationFrame§.
- Links: §<a href="Note name">§ opens a note in Obsidian; §https://…§ opens the system browser; the block itself never navigates.

## Runtime API: §window.prism§

| API | Description |
| --- | --- |
| §prism.theme§ | §{ dark, mode, vars, palette }§ – current Obsidian theme. |
| §prism.onTheme(cb)§ | Called with §prism.theme§ after theme or light/dark changes. Returns an unsubscribe function. CSS variables update automatically; use this only for canvas/JS-drawn colors. |
| §prism.palette§ | 8 categorical colors from the theme (also §--prism-series-1§…§--prism-series-8§). |
| §prism.color("--text-accent")§ | Resolved value of a theme variable. |
| §prism.notes({ folder?, tag?, limit?, sort?, order? })§ | Promise of §[{ path, name, folder, title, tags, frontmatter, mtime }]§ (read-only metadata, no note contents). §folder§ = path prefix, §tag§ matches nested tags, §limit§ ≤ 5000 (default 1000), §sort§ = §"mtime"§ (default) / §"path"§ / §"title"§, §order§ = §"desc"§ / §"asc"§. |
| §prism.notes({ …, include: ["links", "backlinks", "headings", "tasks"] })§ | Adds per note: §links§ (resolved vault paths; unresolved links as written), §backlinks§ (paths linking here), §headings§ (§[{ level, text, line }]§), §tasks§ (§[{ text, status, done, line, due?, scheduled?, start?, doneDate?, priority?, tags }]§ – Tasks-plugin emoji fields 📅 ⏳ 🛫 ✅ and priorities 🔺⏫🔼🔽⏬ are parsed out of §text§). Only request what you need. |
| §prism.onNotesChange(cb)§ | Called (debounced) when vault metadata changes; re-query inside. |
| §prism.note()§ | Promise of the block's own note: §{ path, title, tags, frontmatter, mtime, headings, links, backlinks, tasks, tables }§. §tables[i]§ = §{ index, id, heading, lines, columns, rows }§ with typed rows (numbers incl. §0,385§, booleans, empty → §null§; link/emphasis markup stripped). §note.table(ref)§ returns the rows of a table by §"^block-id"§, heading text or index and throws a list of the available tables if none matches. Put §^id§ on its own line after the table (blank line before it) to name a table. Use this to keep data visible and editable as a Markdown table, and frontmatter values as parameters. |
| §prism.onNoteChange(cb)§ | Called when the block's own note changes (text, tables, frontmatter); re-read with §prism.note()§. |
| §prism.edit§ | Changes the block's own note (never another note): §setTask(task, done?)§ checks off (§true§), unchecks (§false§) or, without §done§, toggles a task (one marked §x§ becomes open, any other status (§ §, §/§, §-§, …) becomes §x§) – pass a task from §(await prism.note()).tasks§ (found by text if its line moved) or a 1-based line; §setCell(table, row, column, value)§ sets a cell (§table§ as in §note.table(ref)§, §row§ 0-based like its rows, §column§ header name or index); §addRow(table, values)§ appends a row (§values§ by column name or in column order); §setProperty(key, value)§ sets a frontmatter property (§null§ removes it). All return Promises. Before the first edit the reader sees "Allow edits" below the block (once per block; asked again after its code changes); with "Don't allow", or the setting "Blocks may edit their note" off, or in command-line renders, the Promise rejects – show its message. Edits made in the editor can be undone with Cmd/Ctrl+Z. Update the clicked element at once (optimistic UI, undo it if the Promise rejects) and redraw from §prism.note()§ in §prism.onNoteChange§, which fires right after the edit and whenever the reader edits the note. Use it for habit trackers, task boards, checklists and quick-entry forms. |
| §prism.chart(target, spec)§ | Declarative chart, see "Declarative chart" above. Needs the §chart§ keyword (not for the SVG types §calendar§, §map§, §kpi§, §timeline§, §graph§, §sankey§). |
| §prism.table(target, spec)§ | The table of §§§viz table§ inside HTML blocks (same spec). |
| §prism.format(value, kind?, digits?)§ | Formats in Obsidian's language: §kind§ = §"number"§ (default), §"integer"§, §"percent"§ (0.12 or 12 → 12 %), §"eur"§, §"usd"§, §"date"§. §prism.locale§ is the language tag. |
| §prism.math(target?)§ | Renders §$…$§ / §$$…$$§ in an element (after you inserted text); initial content renders automatically. Needs §katex§/§math§. |
| §prism.data(path, opts?)§ | Promise of a data file's content, read-only: CSV/TSV → array of row objects (numbers/booleans typed, empty → §null§, §rows.columns§ = header), JSON/GeoJSON → parsed, YAML → parsed, TXT → string. §path§ is vault-relative or §./§/§../§ relative to the note. Only files inside the data folders set in Prism's settings; otherwise the promise rejects with the reason. §opts§: §{ typed: false }§, §{ header: false }§ (arrays), §{ delimiter: ";" }§, §{ format: "text" }§. |
| §prism.dataFiles(folder?)§ | Promise of §[{ path, name, folder, ext, size, mtime }]§ – the data files the block may read. |
| §prism.onDataChange(cb)§ | Called with the path when a data file this block read changes; re-read inside. |
| §prism.parseCsv(text, opts?)§ | The same CSV parser for inline CSV text. |
| §prism.http(url, { method?, headers?, query?, body? })§ | Only with Online access → API requests. Promise of §{ url, status, ok, headers, text, json() }§ (non-2xx statuses resolve, check §ok§). §body§: string, or object/array sent as JSON. §prism.http.json(url, opts?)§ returns the parsed JSON and rejects on non-2xx. Show a loading state and the error message in the block; cache with §prism.state§ if the data changes rarely. |
| §prism.perf.watch(cb)§ | Calls §cb(snapshot)§ every second while the block is visible; returns an unsubscribe function. §snapshot§ = §{ time, page: { cpu, memory, blocks }, blocks: [{ key, label, kind: "block"|"web"|"monitor", line, state, cpu, memory, nodes, startupMs, exact }], obsidian: { window, gpu, app, heapBytes } }§ – §cpu§ in % of one core (divide by §navigator.hardwareConcurrency§ for % of the machine), §memory§ in bytes, §window§/§gpu§/§app§ = §{ cpu, memory }§ or §null§ (mobile). Build custom monitors with it; for the standard view use §§§viz monitor§. |
| §prism.monitor(target)§ | The §§§viz monitor§ view (RAM in MB, CPU in % of all cores) inside an HTML block. Returns a stop function. |
| §prism.online§ | §{ http, confirm, web }§ – what the user allowed under Online access. §confirm§: requests wait for the reader's click on "Run requests" (and are never sent in command-line renders). |
| §prism.openNote(path, newTab?, line?)§ | Opens a note (path or link text); §line§ (1-based) scrolls the editor to that line. |
| §prism.state.get(key, fallback?)§ | Synchronous read of persisted per-block state. |
| §prism.state.set(key, value)§ | Persists a JSON value (Promise). §delete(key)§, §keys()§, §all()§, §onChange(cb)§. Max 512 KB per block. |
| §prism.state.bind(input, key, fallback?, onValue?)§ | Two-way binds a form control (element or selector; text, number, range, select, checkbox) to a state key: restores the value, saves on input, calls §onValue(value)§ initially and on every change. Returns an unbind function. |
| §prism.shared§ | Same API as §prism.state§ (§get§, §set§, §delete§, §keys§, §all§, §onChange((all, key) => …)§, §bind§), but shared by all blocks of the same note and persisted. One block holds the controls, other blocks react – e.g. a slider block and a chart block. §set§ also runs the listeners of the setting block. |
| §prism.resize()§ | Re-measure the height now (normally automatic). |
| §prism.toast(msg)§ | Shows an Obsidian notice. |
| §prism.canvas(target)§ | Crisp 2D canvas that follows its element's size: §{ canvas, ctx, width, height, dpr, onResize(cb), clear() }§. §target§ is a canvas or a container with a height (e.g. §.stage§); draw in CSS pixels. |
| §prism.animate(frame, { autoplay?, maxDt? })§ | Calls §frame(dt, t)§ every display frame with real elapsed seconds (clamped, §dt = 0§ on the first call). Pauses off screen and in background tabs, starts paused under reduced motion. Returns §{ play, pause, toggle, playing, time, reset, redraw, onChange(cb) }§. |
| §prism.segmented(target, options, { key?, shared?, value?, onChange?, label? })§ | Renders a segmented control (pill group) into §target§ for 2–6 exclusive options (strings or §{ value, label }§); with §key§ the choice persists in §prism.state§ (or §prism.shared§). §onChange(value)§ runs at once and on every change. Returns §{ value, set(v), el }§. |
| §prism.variants(target, [{ label, render(el) }], { key? })§ | Alternative views of the same content (e.g. bar / line / table) with a switcher; §render§ may return a cleanup function (or a Promise of one). The choice persists. |
| §prism.reducedMotion§ | True when the reader asked the system to reduce motion. |
| Pinch zoom | Readers can pinch to zoom into every block (the host scales the whole frame; nothing to build). Don't add your own ctrl+wheel or pinch zoom just for magnification; if a block needs real zoom (e.g. §d3.zoom§ on a map), its handler calls §preventDefault§ and wins. Plain wheel scrolling always scrolls the note. |
| §prism.displayMode§, §prism.onDisplayMode(cb)§ | §"inline"§ or §"fullscreen"§ (the block's fullscreen button); §html§ has class §is-fullscreen§ there. Show more detail in fullscreen. |
| §prism.section§, §prism.onSection(cb)§ | Scrollytelling: the heading of the note the reader is at (§{ index, heading, level, line }§ or §null§), updated while scrolling. Put the block above short sections whose headings drive it. §null§ in command-line renders. |
| §prism.hoverNote(path, target)§, §prism.hoverEnd()§ | Shows Obsidian's page preview of a note next to an element, rectangle or mouse event (for canvas/SVG hit areas). Links (§<a href="Note">§) and Mermaid §[[links]]§ get it automatically. |

## Live data from web APIs (Online access)

Use this when the user asks for live or current data from a web service (weather, prices, GitHub, a company API, status pages). Prefer §prism.data§ when the data already exists as a file in the vault.

**Choose the tool:** §prism.http§ to fetch data and visualize it with Prism (charts, KPIs, tables); §§§viz web§ to show an existing website or web app as it is; §<iframe>§ inside an HTML block for embeddable widgets (maps, videos, embed URLs) next to your own controls.

**Rules for API blocks:**
- The block must render something useful in every state: §prism.online.http§ false → one line saying that Online access → API requests is off (do not ask the user to enable it; it is their decision); §prism.online.confirm§ true → "Click Run requests below this block" until the data arrives; loading; error (show §err.message§); data. Never leave an empty area.
- Cache the last response with its time in §prism.state§ and show it immediately on load; only fetch again when it is older than a sensible age or the reader clicks a refresh button. This keeps quotas low and makes the block useful without a click.
- Never call §prism.http§ in loops, animation frames or on every input event; debounce inputs (≥ 500 ms) and request only what is shown.
- Parameters (city, repository, ids, date range) belong in the note's frontmatter (§(await prism.note()).frontmatter§) or in a control bound with §prism.state.bind§ / §prism.shared.bind§ – not hard-coded in several places.
- Use public endpoints without keys where possible. Never write API keys, tokens or passwords into a block on your own; if an API needs one, tell the user it would be stored in plain text in the note and let them decide.
- Name the source (host and time of the data) in a §.caption§ under the visual.
- Command-line renders: with §prism.online.confirm§ (default) no request is sent, so the snapshot shows the waiting (or cached) state. That is expected, not an error – check that this state looks right, then tell the user to click "Run requests" in Obsidian.

§§§§
§§§viz id=weather title="Wetter jetzt"
<div class="toolbar"><span class="label" id="place"></span><button class="chip" id="refresh">Aktualisieren</button></div>
<div class="grid" id="out"></div>
<p class="caption" id="msg"></p>
<script>
const out = document.getElementById("out"), msg = document.getElementById("msg");
const MAX_AGE = 15 * 60 * 1000;
function show(entry) {
  const c = entry.data.current;
  out.innerHTML = "";
  for (const [label, value] of [["Temperatur", prism.format(c.temperature_2m, "number", 1) + " °C"], ["Wind", prism.format(c.wind_speed_10m, "number", 0) + " km/h"]]) {
    const card = out.appendChild(document.createElement("div"));
    card.className = "card";
    card.innerHTML = '<div class="label"></div><div class="kpi"></div>';
    card.children[0].textContent = label;
    card.children[1].textContent = value;
  }
  msg.textContent = "Quelle: api.open-meteo.com · Stand " + new Date(entry.at).toLocaleTimeString(prism.locale);
}
async function load(force) {
  const fm = (await prism.note()).frontmatter;
  const lat = fm.lat ?? 49.41, lon = fm.lon ?? 8.69;
  document.getElementById("place").textContent = fm.ort ?? "Heidelberg";
  const cached = prism.state.get("cache");
  if (cached) show(cached);
  if (cached && !force && Date.now() - cached.at < MAX_AGE) return;
  if (!prism.online.http) { if (!cached) msg.textContent = "Live-Daten sind aus (Einstellungen → Prism → Online access → API requests)."; return; }
  if (!cached) msg.textContent = prism.online.confirm ? "Klicke unter dem Block auf „Run requests“, um die Daten zu laden." : "Lade …";
  try {
    const data = await prism.http.json("https://api.open-meteo.com/v1/forecast", { query: { latitude: lat, longitude: lon, current: "temperature_2m,wind_speed_10m" } });
    const entry = { at: Date.now(), data };
    await prism.state.set("cache", entry);
    show(entry);
  } catch (err) {
    msg.textContent = "Fehler: " + err.message;
  }
}
document.getElementById("refresh").onclick = () => load(true);
load(false);
</script>
§§§
§§§§

**Web page blocks:** §§§viz web height=600§ with the URL as body (add §theme: dark§ only if asked). Put one sentence above it saying what the page is. When Online access → Web pages is off the block explains that itself. Command-line renders show a placeholder card.

## Theme and design rules

- Never hard-code colors. Use Obsidian variables, all available on §:root§: §--background-primary§, §--background-secondary§, §--background-modifier-border§, §--text-normal§, §--text-muted§, §--text-faint§, §--text-accent§, §--interactive-accent§, §--text-on-accent§, §--text-error§, §--text-success§, §--text-warning§, §--color-red|orange|yellow|green|cyan|blue|purple|pink§, §--font-text§, §--font-monospace§, §--radius-m§ and more. §html§ has class §theme-dark§ / §theme-light§.
- The page background is transparent so the block blends into the note. Keep it that way; use §.card§ for surfaces. Exception: scenes such as simulations or particle animations may sit on a dark, rounded "stage" element that stays dark in both themes, with its own light colors.
- Canvas animations: use §prism.canvas§ and §prism.animate§; they handle §devicePixelRatio§, resizing, real elapsed time, pausing off screen and reduced motion. Redraw on §scene.onResize§ with §loop.redraw()§.
- Default stylesheet styles headings, tables, buttons, inputs, code. Helper classes: §.card§, §.grid§ (responsive auto-fit columns), §.row§ (wrapping flex), §.stack§, §.kpi§ (big number), §.label§, §.muted§, §.faint§, §.badge§, §.accent§, §.error§, §.success§, §.warning§. §button.primary§ is the accent button.
- Building blocks for interactive scenes (use them instead of writing the CSS yourself): §.toolbar§ (row of controls above the visual), §.segmented§ (made by §prism.segmented§), §button.chip§ with §aria-pressed§ (toggle), §button.icon-button§ with an inline §<svg viewBox="0 0 16 16">§ (play, pause, reset), §.stage§ (dark rounded scene surface, about 240–360 px high, taller in fullscreen), §.hud§ inside a stage (monospace values in its bottom corners, §<b>§ for values), §.caption§ (muted line below the visual).
- Width is the note column (often 600–900 px; mobile ~360 px). Use relative widths, §viewBox§ for SVG (§width:100%;height:auto§), wrap text.
- Auto-height measures §body§. Never use §100vh§, §height:100%§ on §html/body§ or §position:fixed§ layouts; give charts an explicit container height, e.g. §<div style="height:260px"><canvas></canvas></div>§ with Chart.js §maintainAspectRatio:false§. Use §height=N§ for canvas/WebGL scenes.
- SVG presentation attributes do not resolve §var()§ reliably; style SVG through a §<style>§ block (§.node rect { fill: var(--background-secondary) }§).
- Chart.js: datasets without colors get the theme palette and charts update on theme change. Mermaid: §.mermaid§ elements render with theme colors. D3: use §prism.palette§ for ordinal scales.
- Dates: "today" is the local date, never §new Date().toISOString().slice(0, 10)§ (UTC, wrong near midnight); §new Date().toLocaleDateString("sv-SE")§ gives YYYY-MM-DD.
- Keep blocks self-contained and small. Load data with §prism.notes()§ / §prism.data()§ instead of hard-coding vault data; cite the data file in the note text.

## Render check from the command line (use after every edit)

§§§bash
node .obsidian/plugins/prism-viz/scripts/prism-render.mjs "Folder/Note.md"
§§§

Renders all §viz§ blocks of the note in the running Obsidian app (the note does not need to be open) and prints JSON: §{ status, blocks: [{ block, lines, status, errors: [{ kind, line, message }], height, snapshot, snapshotFile, change? }] }§. §status§ is §ok§, §warning§, §error§ or §failed§; exit code 0 = ok/warning, 1 = block errors, 2 = render failed, 3 = Obsidian not reachable. §snapshotFile§ is an absolute path to a PNG of the block – open it to check the visual result. Options: §--no-snapshot§, §--width 720§, §--timeout 60§. Equivalent URI: §obsidian://prism?vault=<name>&render=<path>&id=<id>§, result in §.prism/renders/<id>.json§ and §.prism/renders/latest.json§.

§change§ (only for a block that had a snapshot before, in the same theme) compares the new snapshot with the previous one: §{ since, pixels, before: { width, height }, after: { width, height } }§ – §pixels§ is the share of changed pixels in percent. A large change in a block you did not mean to change, or a size jump, usually means a broken layout: open both looks (the snapshot) and check. §0§ means the block looks exactly as before.

Check without Obsidian: §node .obsidian/plugins/prism-viz/scripts/prism-render.mjs --lint "Folder/Note.md"§ (or §--lint --all [folder]§) needs no running Obsidian and no snapshot. It reads the note and the vault files and reports YAML/JSON errors in specs, unknown keys, missing tables and columns, and syntax errors in inline scripts, in the same JSON shape as the render (§status§, §blocks[].errors§; §--all§ gives §{ notes, ok, results }§). Exit code 0 = ok/warning, 1 = errors, 4 = file not found. It is static: nothing runs, so runtime errors, §source: notes§ / §tasks§ / §links§ columns and the picture itself are only checked by the render. Recommended: lint after every edit, render when lint is clean.

Workflow: write the block → run the command → fix every error at the reported note line → look at the snapshot → repeat until §status§ is §ok§.

More: §--all [folder]§ renders every note with viz blocks and prints a summary (§{ notes, ok, changed, results: [{ note, status, blocks, problems, changed: [{ block, lines, pixels, before, after }] }] }§; add §--snapshot§ for PNGs and the comparison with the previous snapshots, e.g. after a Prism update).
Markdown tables in notes (for §prism.note()§, §source: ^id§): numbers may be written the German way (§1.500,50§, §0,385§), with units (§1.500 €§, §12 %§ – the table then formats the column as currency/percent) and §–§ for "no value".

## Errors and self-check

- Errors in blocks (§window.onerror§, unhandled rejections, §console.error§, CSP violations, Mermaid parse errors, timeouts) appear as a badge on the block and are written to §.prism/errors.json§ in the vault root:
  - §blocks["<note path>#<index>"]§ → §{ status: "ok"|"error"|"warning"|"rendering"|"interrupted", renderedAt, errors, warnings, lines: { start, end }, snapshot? }§. §interrupted§ means the block was unloaded before it finished loading – that is not a verdict; render the note with the command below.
  - §errors[]§ → §{ block, notePath, lines, line, blockLine, kind, message, origin, time }§, newest first. §line§ is the 1-based line in the note; §origin§ is §"block"§ for your code, §"lib:<name>"§ for a bundled library.
- Index = 0-based position of the §viz§ block in the note; with §id=name§ the key is §<note path>#<name>§. HTML files use §file:<path>§.
- A block's entries are refreshed every time it renders: when it is visible in Obsidian or via the render command above. Prefer the render command; when reading §errors.json§ directly, check that §renderedAt§ is newer than your edit.
- Snapshots (optional setting): a PNG of each successfully rendered block at §.prism/snapshots/<hash>.png§; the path is in §blocks[…].snapshot§ and §.prism/snapshots/index.json§.

## Text for CLAUDE.md / AGENTS.md

§§§markdown
## Visualizations (Prism)
This vault has the Prism plugin. For charts, diagrams, dashboards and interactive widgets, write a §§§viz code block (HTML/SVG/JS) instead of images or external tools. Read PRISM.md in the vault root before writing one. Rules: use Obsidian CSS variables (no hard-coded colors), no network (unless the user enabled Online access: prism.http and §§§viz web), no 100vh; load note metadata via prism.notes() and CSV/JSON data files via prism.data("path") instead of copying data into the block. After every edit run §node .obsidian/plugins/prism-viz/scripts/prism-render.mjs "<note path>"§, fix all reported errors and look at the snapshot PNG.
§§§
`;

export function agentRules(): string {
	const libs = Object.entries(LIBRARIES)
		.map(([name, info]) => `  - §${name}§${info.aliases.length ? ` (${info.aliases.map((a) => `§${a}§`).join(", ")})` : ""}: ${info.description}`)
		.join("\n");
	const frontmatter = [
		"---",
		"type: Reference",
		"title: Prism agent reference",
		"description: Syntax, runtime API, design rules and error log of the Prism visualization plugin, for AI agents.",
		"tags: [prism, agents, visualization]",
		"status: draft",
		"generated:",
		`  by: plugin:prism-viz/${PRISM_VERSION}`,
		`  at: "${new Date().toISOString().replace(/\.\d+Z$/, "Z")}"`,
		"---",
	].join("\n");
	const body = TEXT.replace("@@MARKER@@", RULES_MARKER)
		.replace("@@VERSION@@", PRISM_VERSION)
		// Function replacer: the library texts contain "$`" and "$$", which a
		// replacement string would expand as special patterns.
		.replace("@@LIBS@@", () => libs)
		.replace(/§/g, "`");
	return frontmatter + "\n" + body.trimStart();
}
