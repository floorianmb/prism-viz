<p align="center">
  <img alt="Prism – let your AI agent draw in Obsidian and see its own mistakes." src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/banner-dark.png" width="100%">
</p>

<p align="center">
  Interactive charts, diagrams, dashboards and formulas right inside your notes.<br>
  Offline, in your vault's theme, safely sandboxed – and built so Claude Code and Codex can render, check and fix what they write.
</p>

<p align="center">
  <a href="https://community.obsidian.md/plugins/prism-viz"><img alt="Obsidian downloads" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27prism-viz%27%5D.downloads&label=downloads&logo=obsidian&logoColor=white&style=flat-square&color=483699"></a>
  <a href="https://github.com/floorianmb/prism-viz/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/floorianmb/prism-viz?style=flat-square&color=7c3aed"></a>
  <img alt="Obsidian 1.10+" src="https://img.shields.io/badge/Obsidian-1.10%2B-483699?style=flat-square&logo=obsidian&logoColor=white">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-0d9488?style=flat-square">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/floorianmb/prism-viz?style=flat-square&color=64748b"></a>
</p>

<p align="center">
  <a href="#new-in-10">New in 1.0</a> ·
  <a href="#install">Install</a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="docs/templates.md">Templates</a> ·
  <a href="#use-it-with-ai-coding-agents">With AI agents</a> ·
  <a href="#features">Features</a> ·
  <a href="#network-use-and-privacy">Privacy</a> ·
  <a href="examples/">Example vault</a> ·
  <a href="https://github.com/floorianmb/prism-viz/discussions">Discussions</a>
</p>

## New in 1.0

- **[Convert Charts blocks](docs/coming-from-charts.md)**: move the ` ```chart ` blocks of Obsidian Charts to Prism with one command. You see a preview first.
- **[Charts from another note](docs/tables.md)**: point a chart at a table in a different note. It updates when you edit the table. `layout: rows` reads tables with the months across the top.
- **[Four note templates](docs/templates.md)**: reading year, habit heatmap, study dashboard and monthly budget.
- **One command for the agent skill**: `npx skills add floorianmb/prism-viz`, for Claude Code, Codex, Cursor and more.

## New in 0.9.5

### Build a dashboard in Prism Home

Click the **house icon** in Obsidian, then **Widgets**. Drag **Currently reading**, **Focus timer** and **Open tasks** onto your dashboard. Click the sliders on a card to change its size, color or settings.

<p align="center">
  <img alt="Prism Home showing a book at 65% progress, a 25-minute timer, five reading days, a pages-per-day chart and book club tasks" src="https://raw.githubusercontent.com/floorianmb/prism-viz/07994ff71b98a09ab025fb5e8f4e0ceb3ca38a80/docs/media/screenshots/home-reading-room.png" width="800">
</p>

Pick from 23 widgets or start with a layout under **Widgets → Community**. On macOS, you can also [control Spotify](docs/spotify.md). Want a custom widget? **Ask agent** gives you a prompt to take to Claude Code or Codex.

### Edit a chart with your mouse

Open the [reading log](examples/33%20Reading%20trends.md) in Obsidian and click **Edit in Studio** on the first chart. Switch from bars to a line or change the rolling average from three days to seven. Watch the preview update, then choose **Apply and pin** to save the chart to your note and Home.

<p align="center">
  <img alt="Prism Studio previewing daily page counts as purple bars with a dashed three-day average next to the chart controls" src="https://raw.githubusercontent.com/floorianmb/prism-viz/07994ff71b98a09ab025fb5e8f4e0ceb3ca38a80/docs/media/screenshots/studio-reading-log.png" width="800">
</p>

### Share an interactive note with anyone

Open the [book list](examples/19%20Cross-filter.md) and run **Prism → Export live document**. Send the HTML file to your book club. Even without Obsidian, readers can open it offline in a browser and click the purple slice to see just the three novels.

<p align="center">
  <img alt="An offline Live Document with Novel selected in the chart and three matching books in the table below" src="https://raw.githubusercontent.com/floorianmb/prism-viz/07994ff71b98a09ab025fb5e8f4e0ceb3ca38a80/docs/media/screenshots/live-reading-list.png" width="800">
</p>

The file includes all table rows, even those hidden by a filter. [See what gets shared and how to exchange editable widgets and layouts](docs/home.md#edit-present-and-share).

## More examples

<p align="center">
  <img alt="A reading dashboard rendered by Prism from a Markdown table: KPI cards, a progress bar chart and a doughnut chart" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/dashboard.png" width="720">
  <br><sub>A dashboard built from a plain Markdown table in the same note. Edit the table and the charts follow.</sub>
</p>

<table>
  <tr>
    <td width="50%"><img alt="Stacked bar chart from a YAML spec" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/no-code-chart.png"><br><sub><b>No-code charts</b>: a YAML spec pointing at a table</sub></td>
    <td width="50%"><img alt="Line chart driven by a slider" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/explorable.png"><br><sub><b>Explorable explanations</b>: a slider in one block drives a chart in another</sub></td>
  </tr>
  <tr>
    <td><img alt="Animated canvas scene with glowing dots on a sine wave" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/scene.png"><br><sub><b>Scenes</b>: <code>prism.canvas</code> + <code>prism.animate</code>, paused off screen</sub></td>
    <td><img alt="Stacked bar chart of notes by type and status" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/vault-overview.png"><br><sub><b>Your vault as data</b>: <code>prism.notes()</code> over frontmatter</sub></td>
  </tr>
  <tr>
    <td><img alt="Mermaid flowchart whose nodes link to notes" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/diagram.png"><br><sub><b>Mermaid</b>: <code>[[links]]</code> in nodes open the note</sub></td>
    <td><img alt="LaTeX formulas rendered with KaTeX" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/formulas.png"><br><sub><b>Formulas</b>: KaTeX, offline, with mhchem</sub></td>
  </tr>
  <tr>
    <td><img alt="Forgetting curve chart that changes with the section being read" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/scrollytelling.png"><br><sub><b>Scrollytelling</b>: the chart follows the section you are reading</sub></td>
    <td><img alt="Open and done tasks per note as stacked bars" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/tasks.png"><br><sub><b>Tasks across the vault</b>: <code>prism.notes({ include: ["tasks"] })</code></sub></td>
  </tr>
  <tr>
    <td><img alt="GitHub repository stats loaded live from the GitHub API" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/api-repo.png"><br><sub><b>Live API data</b> (opt-in): <code>prism.http.json</code>, sent by Obsidian, no CORS</sub></td>
    <td><img alt="Temperature forecast chart loaded live from Open-Meteo" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/api-forecast.png"><br><sub><b>Charts from web APIs</b>: cached in <code>prism.state</code>, every loading state handled</sub></td>
  </tr>
  <tr>
    <td><img alt="obsidian.md shown inside a note with back, forward and reload" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/web-webview.png"><br><sub><b>Web pages</b> (opt-in): <code>```viz web</code> as a desktop webview, works for sites that refuse framing</sub></td>
    <td><img alt="Wikipedia article shown in an iframe inside a note" src="https://raw.githubusercontent.com/floorianmb/prism-viz/main/docs/media/screenshots/web-iframe.png"><br><sub><b>…or as an iframe</b>: <code>mode: iframe</code>, also on mobile</sub></td>
  </tr>
</table>

<p align="center"><sub>All of these are in the <a href="examples/">example vault</a>, together with variants, a link graph, the page monitor, a Bases chart and an HTML widget. Screenshots are real renders in Obsidian's default dark theme.</sub></p>

## Why Prism?

- **🤖 Built for agents.** Your agent writes a ` ```viz ` block, renders the note from the command line and gets back errors *with note line numbers* plus a PNG snapshot. It fixes the block until the render is clean, with no copy-pasting screenshots back and forth. A ready-made skill teaches Claude Code and Codex how to do it.
- **📒 Your notes are the data.** Chart a Markdown table, the frontmatter of every note, your tasks, links and backlinks, or a CSV in your vault. Edit the note and the chart follows. Widgets can write back too: check off tasks, fill in a habit tracker, set a property.
- **🎨 Looks like it belongs.** Blocks pick up your theme's colors and fonts, switch live between light and dark, size themselves and show up in PDF exports.
- **🔒 Safe by default.** Every block runs in a sandboxed iframe with a strict CSP and no network access. Chart.js, D3, Mermaid, three.js and KaTeX are bundled, so everything works offline.

## Install

> [!WARNING]
> Prism is an Obsidian plugin and is only distributed through the [Obsidian Community Plugins directory](https://community.obsidian.md/plugins/prism-viz) and this repository ([releases](https://github.com/floorianmb/prism-viz/releases)). There is no Windows app or installer. Do not run `.zip` or `.exe` downloads offered as "Prism" on other sites or in copied repositories.

**From the [Obsidian Community Plugins directory](https://community.obsidian.md/plugins/prism-viz)** (recommended)
1. Open *Settings → Community plugins → Browse* and search for **Prism**.
2. Select *Install*, then *Enable*.

**With [BRAT](https://github.com/TfTHacker/obsidian42-brat)** (for beta versions)
1. Install and enable *BRAT* from the community plugins.
2. Run *BRAT: Add a beta plugin for testing* and enter `floorianmb/prism-viz`.
3. Enable **Prism** under *Settings → Community plugins*.

**Manually**
1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/floorianmb/prism-viz/releases/latest).
2. Put them in `.obsidian/plugins/prism-viz/` inside your vault.
3. Reload Obsidian and enable **Prism**.

**Just looking?** Open the [`examples/`](examples/) folder as a vault. It has a note for every feature.

## Quickstart

Put a table in a note and add a chart below it. No code needed:

````markdown
| Month | Notes | Tasks done |
| ----- | ----: | ---------: |
| Jan   |    34 |         21 |
| Feb   |    41 |         29 |
| Mar   |    57 |         38 |
^stats

```viz chart title="My vault in Q1"
type: bar
source: ^stats
x: Month
```
````

Change a number in the table and the chart updates. Want more? A ` ```viz ` block takes any HTML, SVG and JavaScript, with the bundled libraries and a `prism` API for your notes:

````markdown
```viz chart title="Notes by type"
<canvas id="c"></canvas>
<script>
prism.notes().then(notes => {
  const counts = {};
  for (const n of notes) { const t = n.frontmatter.type ?? "(none)"; counts[t] = (counts[t] || 0) + 1; }
  new Chart(c, { type: "bar", data: { labels: Object.keys(counts), datasets: [{ data: Object.values(counts) }] },
                 options: { plugins: { legend: { display: false } } } });
});
</script>
```
````

Or start from a template: *Prism: Insert starter* (dashboard, architecture diagram, timeline, chart from frontmatter, chart from a table, formula).

Four finished notes to copy, with sample data to replace: [reading year, habit heatmap, study dashboard and monthly budget](docs/templates.md).

### Coming from Obsidian Charts?

*Prism: Convert Charts blocks* turns existing ` ```chart ` blocks into Prism charts. You see a preview first, and your note stays as it is until you confirm. [What is converted and what is different](docs/coming-from-charts.md).

## Use it with AI coding agents

Prism ships as a standard [Agent Skill](https://agentskills.io) (`skills/prism/`) with the offline linter and live render CLI bundled inside — no extra vault setup required.

1. **Install the skill** (pick your agent):

   **Universal (Claude Code, Codex, Cursor, OpenCode, Gemini CLI, Windsurf, Antigravity, …)** via [skills.sh](https://skills.sh):
   ```bash
   npx skills add floorianmb/prism-viz
   ```

   **Claude Code plugin marketplace:**
   ```bash
   claude plugin marketplace add floorianmb/prism-viz
   claude plugin install prism@prism-viz
   ```
   *(Or inside a Claude Code session: `/plugin marketplace add floorianmb/prism-viz` then `/plugin install prism@prism-viz`.)*

   **Codex / Antigravity:**
   ```bash
   codex plugin marketplace add floorianmb/prism-viz
   # or
   agy plugin install https://github.com/floorianmb/prism-viz
   ```

   <details>
   <summary>Manual install / pin to a specific vault or Prism version</summary>

   Run *Prism: Install agent skill* inside Obsidian for the pre-filled command, or run:
   ```bash
   d="$(mktemp -d)" && git clone --depth 1 https://github.com/floorianmb/prism-viz.git "$d" && node "$d/scripts/install-skill.mjs" --vault '/path/to/your/vault' && rm -rf "$d"
   ```
   From a local clone: `npm run install-skill -- --vault '/path/to/your/vault'`.
   For plain-text vault rules, run *Prism: Generate agent rules* to write `PRISM.md` and a snippet for `CLAUDE.md` / `AGENTS.md`.
   </details>

2. **Ask for a visualization**, e.g. *"Add a dashboard of my reading list to Books.md"*.
3. **The agent closes the loop** on its own:

   ```bash
   # 1. Static offline check (no Obsidian required): YAML, tables, columns, JS syntax
   node scripts/prism-render.mjs --lint "Books.md"

   # 2. Live headless render in Obsidian: line-numbered errors + PNG snapshots + pixel diff
   node scripts/prism-render.mjs "Books.md"
   ```

   `prism-render.mjs` auto-detects the vault from the note path or current working directory (or accepts `--vault "/path/to/vault"`).

   Without Obsidian running, `--lint` checks the note offline and prints the same JSON (`0` = ok, `1` = errors, `4` = file not found). See [`docs/lint.md`](docs/lint.md).

   With Obsidian running, the note renders invisibly in the background. The command prints JSON with every error (note line, origin, message), the paths of the PNG snapshots, and the `change` pixel-diff percentage against the previous render (`0` = ok, `1` = block errors, `2` = render failed, `3` = Obsidian not reachable). The agent fixes the block, looks at the snapshot and renders again until the result is clean.

If something breaks while you are reading, use *Copy prompt for agent* in the block's menu or error panel. It copies the location, the errors, the source and the render command, ready to paste.

## Features

<details>
<summary><b>Visualize anything</b>: HTML/JS blocks, no-code charts, tables, formulas, Mermaid, Bases, HTML files</summary>

- **`viz` code blocks** (Live Preview and Reading view): HTML fragment or full document, rendered in an iframe via `srcdoc`. Info line: library keywords `chart`, `d3`, `mermaid`, `three`, plus `height=N`, `title="…"`, `id=name`, `raw`, `eager`, `notoolbar`, `source`. All libraries are bundled into `main.js`.
- **No-code charts**: a ```` ```viz chart ```` block may contain a YAML spec instead of HTML (`type`, `source: ^table-id | table:<heading> | "[[Note#^table-id]]" | file.csv | notes`, `layout`, `x`, `y`, `series`, `filter`, `aggregate`, `sort`, `stacked` …).
- **Charts from tables**, in this note or another one: `source: "[[Budget#^costs]]"` follows the table while you edit it, `layout: rows` makes every row a series. See [`docs/tables.md`](docs/tables.md).
- **Charts from frontmatter**: `source: notes` gives one row per note (title, every property, folder, modified, tags), narrowed with `folder:` and `tag:`; `aggregate: count | sum | avg | min | max` groups them. "Notes per status" or "mood over time" in five lines of YAML. See [`docs/frontmatter-charts.md`](docs/frontmatter-charts.md).
- **Charts from tasks**: `source: tasks` gives one row per task of your notes (text, done, due, done date, priority, tags, note): open tasks per project or tasks done per day without code.
- **Calendar heatmaps and maps**: `type: calendar` shows one cell per day (daily notes, habits, tasks done; a click opens the day's note), `type: map` colors the regions of a GeoJSON file from your vault. See [`docs/calendar-and-map.md`](docs/calendar-and-map.md).
- **Reading trends** — Add `movingAverage: 7` to smooth daily variation or `cumulative: true` to track a goal. Use `gaps: break` for unknown measurements and `gaps: zero` for days off. Try the [editable reading log](examples/33%20Reading%20trends.md).
- **Periods, goals, computed columns**: `group: month` counts or sums dates per day, week, month, quarter or year; `goal: 40` and `lines` draw reference lines; `compute: { pace: "pages / days" }` adds columns (charts and tables, no `eval`). See [`docs/periods-goals-compute.md`](docs/periods-goals-compute.md).
- **KPI tiles, timelines, link graphs, flows**: `type: kpi` (big numbers, change to the last period, sparkline, goal bar), `type: timeline` (Gantt from tasks or notes), `source: links` + `type: graph` (the link network of your notes) and `type: sankey`. See [`docs/new-chart-types.md`](docs/new-chart-types.md).
- **Click to source**: a click on a bar, point or segment of a chart without `select` opens the table row in the note, the note or the task's line behind it. See [`docs/cross-filter.md`](docs/cross-filter.md).
- **Cross-filter**: `select: genre` on a chart and `filter: { genre: $shared.genre }` on a table or chart: a click on a bar filters the other blocks of the note. See [`docs/cross-filter.md`](docs/cross-filter.md).
- **Tables**: ```` ```viz table ```` renders a searchable, sortable table with locale number formats, source links and confidence badges.
- **Formulas**: ```` ```viz math ```` renders LaTeX with KaTeX (offline, fonts inlined, mhchem).
- **Mermaid that navigates**: `A["[[Note]]"]` labels open the note on click.
- **Bases**: a "Prism chart" view for `.base` files (Obsidian 1.10+): group by a property, count or aggregate a value, split into series, stacked, sorted; also as calendar and map.
- **HTML files**: `![[file.html]]` embeds use the same renderer, and `.html` files open in a Prism view. Options via `<meta name="prism" content="chart height=400">`, `<!-- prism: … -->` or `![[file.html|height=400]]`.
- **Page monitor**: ```` ```viz monitor ```` shows RAM and CPU of the page it is on.

</details>

<details>
<summary><b>Your notes as data</b>: tables, frontmatter, tasks, links, CSV/JSON files</summary>

- **`prism.note()`** returns the block's own note: frontmatter, headings, links, backlinks, tasks and typed Markdown tables (German number formats, units, `–` as empty). `prism.onNoteChange` follows edits.
- **`prism.notes({ folder, tag, limit, sort, order, include })`** queries the vault (read-only path, title, tags, frontmatter, mtime). `include: ["links", "backlinks", "headings", "tasks"]` adds those per note, and tasks carry Tasks-plugin dates and priorities. `prism.onNotesChange` fires on changes.
- **Widgets that edit their note**: `prism.edit.setTask`, `setCell`, `addRow` and `setProperty` change the block's own note: habit trackers, checklists, boards, quick-entry forms. Each block asks once ("Allow edits"), changes in the editor can be undone with Cmd/Ctrl+Z, and other notes are never touched. See [`docs/note-edits.md`](docs/note-edits.md).
- **Data files**: `prism.data("folder/file.csv")` reads CSV/TSV (row objects, column-wise typed), JSON/GeoJSON, YAML and TXT. Access is read-only and limited to the folders listed under *Data folders* in the settings (empty = off; notes and hidden files are never readable). `prism.dataFiles(folder?)` lists them, `prism.onDataChange(cb)` follows changes, and `prism.parseCsv(text)` parses inline CSV.

</details>

<details>
<summary><b>Explorable explanations and scenes</b>: shared state, sliders, scrollytelling, animation</summary>

- **Shared state**: `prism.shared` is state shared by all blocks of a note. `prism.state.bind` / `prism.shared.bind` two-way bind form controls, so a slider in one block can drive charts in others.
- **Scrollytelling**: `prism.onSection(cb)` reports the heading the reader is at while scrolling.
- **Variants**: `prism.variants` shows alternative views of the same content with a persisted switcher.
- **Building blocks**: `prism.canvas` (crisp canvas that follows its element), `prism.animate` (frame loop with real elapsed time that pauses off screen and respects reduced motion), `prism.segmented` (persisted segmented control) and the classes `.toolbar`, `.stage`, `.hud`, `.chip`, `.icon-button`, `.caption`.
- **Persisted state**: `prism.state.get/set/delete` is stored in the plugin data, and `localStorage` is shimmed onto it. Give a block `id=name` to pin its state; without an id, the state moves along with the block when blocks above it are inserted, removed or edited. See [`docs/block-state.md`](docs/block-state.md).

</details>

<details>
<summary><b>Built for agents</b>: headless render CLI, error log with note lines, skill, gallery</summary>

- **Render on demand**: `obsidian://prism?render=<note path>[&id=…&snapshot=0&width=720&timeout=60]` renders every viz block of a note (or an HTML file) invisibly in the running app and writes `.prism/renders/<id>.json` and `latest.json` (status, errors with note lines, snapshot paths, and how much each block's snapshot changed since the last render). The CLI `scripts/prism-render.mjs` wraps it. `--all [folder]` renders every note with viz blocks and prints a summary. On macOS Obsidian stays in the background.
- **Offline check**: `prism-render.mjs --lint "<note>"` (or `--lint --all [folder]`) finds spec and script errors without Obsidian. See [`docs/lint.md`](docs/lint.md).
- **Errors in the editor**: the lines that caused an error or warning are underlined in Live Preview and source mode, with the message at the end of the line. See [`docs/editor-errors.md`](docs/editor-errors.md).
- **Error feedback**: `window.onerror`, unhandled rejections, `console.error`, CSP violations, Mermaid errors and timeouts show up as a badge and are written to `<vault>/.prism/errors.json` with note path and line numbers. Optional PNG snapshots go to `.prism/snapshots/`.
- **Agent skill** ([`skills/prism/`](skills/prism/)): `SKILL.md` with the plan → write → lint → render → fix workflow, `design.md` with the quality bar, `reference.md` with the full API, and bundled `scripts/prism-render.mjs` + `scripts/prism-lint.mjs`. Install with `npx skills add floorianmb/prism-viz` or via *Prism: Install agent skill*.
- **Gallery**: *Prism: Open gallery* lists every viz block of the vault with its latest snapshot and render status. *Render previews* renders the missing ones.

</details>

<details>
<summary><b>Feels native</b>: theme bridge, auto-height, page previews, fullscreen, PDF export, block menu</summary>

- **Theme bridge**: Obsidian's CSS variables (colors, fonts, sizes, palette) are available inside the frame and update live on theme and light/dark changes. A default stylesheet and helper classes (`.card`, `.grid`, `.row`, `.kpi`, …) are included; opt out with `raw`. Chart.js and Mermaid follow the theme automatically.
- **Auto-height** via `ResizeObserver`, cached per block so re-renders do not jump.
- **Pinch to zoom**: pinch on the trackpad or touch screen to zoom into any block (up to 500 %, never below 100 %, no empty space around the content). Scrolling keeps scrolling the note; drag to move around while zoomed. See [`docs/pinch-zoom.md`](docs/pinch-zoom.md).
- **Page previews**: note links inside blocks show Obsidian's hover preview after a short rest on the link (*Settings → Prism → Link preview delay*, default 0.6 s; `prism.hoverNote` for canvas/SVG hit areas). Blocks know about fullscreen via `prism.displayMode`.
- **PDF export**: each block is rendered in the light theme and replaced by a static PNG.
- **Baked images for Publish and GitHub**: *Prism: Bake blocks as images* saves a PNG of every block of a note and links it below the block. Where Prism does not run (Obsidian Publish, GitHub, other apps), readers see the image; in Obsidian with Prism it stays hidden. See [`docs/bake.md`](docs/bake.md).
- **Block menu**: one small ⋯ button opens show source, reload, fullscreen, PNG export, copy as PNG, record a 5 s WebM video, SVG export, CSV export (charts and tables without code: the numbers they show, in your language's number format), save as `.html`, copy source / errors and *Copy prompt for agent*. In blocks with a `title` it sits in the title row, so it never covers the content; otherwise it shows in the top right corner on hover. *Reset zoom* appears next to it while a block is zoomed.

</details>

<details>
<summary><b>Safe by default</b>: sandbox, CSP, no network, loop guard</summary>

- **Sandbox**: `sandbox="allow-scripts"` (no same-origin, top navigation, popups, forms or modals) and the CSP `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:;` plus `base-uri`/`form-action 'none'`. Messages are accepted only from the block's own frame with a per-render token, and navigation away from the srcdoc is detected and reverted.
- **Network is off** unless you allowlist domains. **Online access** is opt-in and off by default: *API requests* (`prism.http`, requests wait for a click by default, approved per host) and *Web pages* (` ```viz web ` blocks, iframes). Turning either on shows the consequences and asks for confirmation.
- **Robustness**: lazy rendering, loops in user scripts are stopped after 2 s of blocking, a ready/heartbeat watchdog with a Stop button, a crash guard that does not auto-run a block that froze Obsidian before, and full cleanup on unload.

</details>

The complete API is documented in [`skills/prism/reference.md`](skills/prism/reference.md).

## Settings

Open **Settings → Prism** to choose your startup view, connect an agent or change theme sync. **Rendering and diagnostics** contains sizing, link previews, lazy rendering, error reporting and snapshots. **Vault access** and **Online access** control what blocks may read, edit and request. Obsidian 1.13 and later can find these settings through the global settings search.

## Network use and privacy

Prism works offline and does not connect to the internet unless you turn that on yourself.

- **No network by default.** Chart.js, D3, Mermaid, three.js, KaTeX and html-to-image are bundled in `main.js`. The plugin never installs or updates code on its own.
- **No telemetry or ads.** The standard build requires no account. Prism has no backend and sends no usage statistics.
- **Optional local playback on macOS.** Adding [Now playing](docs/spotify.md) lets Prism read and control Spotify on this Mac while the card is visible. macOS may request Automation permission. Prism runs a fixed script through the system's /usr/bin/osascript to communicate with the open app. It sends no vault text, runs no imported commands and uses no Spotify Web API. The card loads album artwork from i.scdn.co over HTTPS. Turn off **Load album covers from Spotify** in the widget editor for local-only playback controls. Prism saves no track details or cover files to the vault or widget exports. Clicking the Spotify logo opens the track in your browser.
- **Opt-in network access.** Only these settings, all empty or off by default, let blocks reach the network. Which remote services are contacted depends entirely on the URLs and domains you put into your notes and settings:
  - *Network allowlist*: blocks may load scripts, styles, images and fonts from, and send requests to, the domains you list here.
  - *Online access → API requests*: blocks may call web APIs with `prism.http` through Obsidian's `requestUrl`, to show live data. By default nothing is sent until you click **Run requests** below the block. The click approves only the hosts the bar names; a request to any other host asks again. See [`docs/online-access.md`](docs/online-access.md).
  - *Online access → Web pages*: ` ```viz web ` blocks and `<iframe>`s may show web pages inside a note.
- **Code in your notes.** A ` ```viz ` block runs the HTML and JavaScript written in the note, in a sandboxed iframe (scripts only, strict CSP, no direct access to Obsidian or your vault, and no network beyond what you allow above). Only use blocks from sources you trust, as with any code you run.
- **Files.** The plugin only works inside your vault. It reads data files from the folders you list under *Data folders* (read-only) and writes to `.prism/` (error log, render results, snapshots), plus files you create on purpose (exports, baked images, `PRISM.md` from *Generate agent rules*). A block changes its own note only through `prism.edit` and only after you clicked *Allow edits* for it (*Settings → Prism → Blocks may edit their note* turns this off). Only the install script for the agent skill (`scripts/install-skill.mjs`) writes outside a vault (`~/.claude/skills`, `~/.codex/skills`), and only when you run it yourself in a terminal; the plugin just shows the command.
- **Vault index.** To answer `prism.notes()` (names, tags, frontmatter, links, tasks), to list data files and to find blocks for the gallery and command-line renders, Prism goes through the file list of your vault. Prism makes this metadata available to your local blocks. A chart or table written in YAML can also show one table of another note that its `source` links to; blocks with code never receive it. If you grant network access, block code can send data to other services.
- **Clipboard.** Prism writes to the clipboard only when you pick a copy action (copy as PNG, copy source or errors, copy prompt, embed link after an export). It never reads the clipboard, and blocks have no clipboard access.
- **Local storage.** Measured block heights and the crash guard use Obsidian's per-vault local storage; block state, dashboard configuration, widget drafts and progress are saved in the plugin’s `data.json`. These can sync with your vault. Widget exports exclude drafts and progress.
- **Desktop only.** The page monitor reads CPU and memory figures of Obsidian's own processes through Electron. These stay on your machine.

## Development

```bash
npm install
npm run build   # type-check, bundle the libraries and main.js, generate skills/prism/reference.md & lint CLI
npm run dev     # watch mode
npm test        # unit tests (test/*.test.ts, Node's test runner; no Obsidian needed)
```

The runtime files are `manifest.json`, `main.js` and `styles.css`. Pushing a tag that matches the manifest version (e.g. `0.3.0`) builds them and publishes a GitHub release.

**Releasing.** `manifest.json` holds the version; the build takes `prism.version` and the version in `PRISM.md` from it. For a release:

1. Set the version in `manifest.json` and `package.json`, run `npm install` (updates `package-lock.json`) and add `"<version>": "<minAppVersion>"` to `versions.json`.
2. Update the title in `WHATS_NEW.md` and add a `## <version> – <date>` section to `CHANGELOG.md`. This section becomes the release notes.
3. Run `npm ci`, `npm test`, `npm run check-version` and `npm run build`. Commit updated generated files, including license notices. Test the production files in a separate vault.
4. Push the reviewed branch and check CI. Use [Review branch](https://docs.obsidian.md/community-directory/manage-entry) in the Community Directory for a preview. The strict PR scanner covers only part of the final review.
5. When ready to publish, push a tag named exactly like the version. Verify the three published files and the subsequent directory review.

<details>
<summary>Project layout</summary>

```
main.ts                   plugin: code block processor, commands, notes query, exports, snapshots
src/frame.ts              one rendered block: iframe lifecycle, message bridge, toolbar, errors, watchdogs
src/document.ts           srcdoc builder (CSP, theme, base CSS, libraries) and line map
src/runtime/prelude.ts    iframe runtime (window.prism), bundled to a string at build time
src/runtime/chartSpec.ts  declarative chart spec → Chart.js config
src/runtime/table.ts      interactive table for ```viz table / prism.table
src/runtime/periods.ts    group: day | week | month | quarter | year (labels, gaps)
src/runtime/compute.ts    compute: expression parser for computed columns (no eval)
src/runtime/kpi.ts        type: kpi tiles
src/runtime/timeline.ts   type: timeline (Gantt)
src/runtime/graph.ts      type: graph (force layout of links)
src/runtime/sankey.ts     type: sankey
src/runtime/trace.ts      click to source: chart label → rows → note or table row
src/basesSpec.ts          spec building for the Bases view (pure, tested)
src/lint.ts               offline check of viz blocks (bundled to scripts/prism-lint.mjs)
src/noteInfo.ts           note tables, headings and tasks for prism.note() / prism.notes({ include })
src/basesView.ts          "Prism chart" view for Obsidian Bases
src/loopGuard.ts          infinite-loop instrumentation (acorn)
src/theme.ts              Obsidian theme → CSS variables
src/errorLog.ts           .prism/errors.json
src/htmlFile.ts           .html view and embeds
src/data.ts               data file path resolution and allowlist
src/perf/                 page monitor: block stats, Electron process metrics
src/online/               opt-in network access: settings + consent, prism.http, ```viz web blocks
scripts/prism-render.mjs  CLI for agents (render a note, print JSON; --lint checks offline; --vault auto-detected)
scripts/prism-lint.mjs    generated from src/lint.ts by scripts/build-lint.mjs, imported by --lint
scripts/build-skill.mjs   generates skills/prism/reference.md from src/agentRules.ts and syncs scripts
scripts/install-skill.mjs manual fallback installer for Codex and Claude Code (+ prism-render.mjs into --vault)
skills/prism/             Agent Skills standard package (SKILL.md, design.md, reference.md, scripts/)
.claude-plugin/           Claude Code plugin & marketplace manifests
.agents/plugins/          Codex / Open Agents plugin marketplace manifest
.cursor-plugin/           Cursor plugin marketplace manifest
.antigravity-plugin/      Antigravity plugin manifest
scripts/test.mjs          runs test/*.test.ts (bundled with esbuild, run with node --test)
test/                     unit tests for the pure modules (document, note edits, charts, data paths, state)
examples/                 example vault with a note per feature
docs/pinch-zoom.md        how pinch zoom works (host transform, gesture messages, clamping)
docs/block-state.md       how prism.state is keyed and moves along when blocks are inserted or removed
docs/online-access.md     online access settings, per-host approval of requests, limits
docs/note-edits.md        prism.edit: API, approval, how edits are applied
docs/tables.md            Markdown tables of this and other notes as source, layout: rows
docs/frontmatter-charts.md  source: notes / tasks and aggregate in declarative charts and tables
docs/calendar-and-map.md  type: calendar and type: map (also in Bases)
docs/cross-filter.md      select and $shared filters between blocks, click to source
docs/periods-goals-compute.md  group, lines, goal, compute
docs/new-chart-types.md   type: kpi, timeline, graph, sankey, source: links
docs/lint.md              prism-render.mjs --lint
docs/editor-errors.md     error marks in the editor
docs/bake.md              baked images for Publish, GitHub and other apps
src/noteEdit.ts           prism.edit: task/cell/row edits on note text, approval bar
src/editorErrors.ts       CodeMirror decorations for block errors
src/bake.ts               baked image lines and relative links
scripts/check-version.mjs checks that manifest, package, versions.json and changelog agree
```

</details>

## Limits

- `errors.json` reflects the last render, either when a block was visible in Obsidian or via `obsidian://prism?render=…`. The render command needs the desktop app (it launches Obsidian if it is not running).
- `![[file.html]]` embeds use Obsidian's internal embed registry. If it is unavailable, embeds fall back to Reading view only.
- PNG export and snapshots use html-to-image. WebGL canvases need `preserveDrawingBuffer: true`, and export needs the block to be visible.

## Community

Built a dashboard, interactive explanation or agent workflow with Prism? Share it in [Show & Tell](https://github.com/floorianmb/prism-viz/discussions/categories/show-and-tell). For questions and feature ideas, use [GitHub Discussions](https://github.com/floorianmb/prism-viz/discussions); for bugs, open an [issue](https://github.com/floorianmb/prism-viz/issues).

## License

MIT, see [`LICENSE`](LICENSE). Third-party licenses: [`THIRD_PARTY_LICENSES.txt`](THIRD_PARTY_LICENSES.txt).
