# Coming from Obsidian Charts

[Obsidian Charts](https://github.com/phibr0/obsidian-charts) by phibr0 has drawn charts in notes for years, and many vaults are full of its ` ```chart ` blocks. If you want to move some or all of them to Prism, one command does it.

![The preview: each chart as Prism draws it, with a checkbox and a note on what changes](media/screenshots/convert-charts.png)

## Convert your charts

1. Open a note with ` ```chart ` blocks and run **Prism: Convert Charts blocks** from the command palette. In a note without such blocks the command lists every note in the vault that has some.
2. Look at the preview. Every chart is drawn the way Prism will show it, with a note where something changes. Clear the checkbox of a chart you want to keep.
3. Choose **Save as a copy** for a second note with the converted charts, or **Replace in note**. When the note is open for editing, Undo brings the originals back.

Nothing is written before you choose one of the two buttons. Charts does not have to be installed, and both plugins can run side by side: Charts draws ` ```chart `, Prism draws ` ```viz `.

## What is converted

| In Charts | In Prism |
| --- | --- |
| `labels` and `series` | `rows`, one line per label |
| `id` of a table in the same note | `source: ^id`, still linked to the table |
| `type: bar` with `indexAxis: y` | `type: hbar` |
| `type: line` with `fill: true` | `type: area` |
| `stacked`, `tension`, `spanGaps`, `beginAtZero`, `legend`, `legendPosition` | the same, as `stacked` or under `options` |
| axis titles, limits, reversed or hidden axes | the same, under `options.scales` |
| colors and other options of a single series | kept, as Chart.js `data` |
| `sankey` | `type: sankey` with `from`, `to` and `flow` |
| ` ```advanced-chart ` | the same Chart.js data and options |

## What is different

- **Tables of another note, and `layout: rows`.** Prism charts read tables of their own note, with one series per column. For these charts the values are copied into the block, so they no longer follow the table. They are not selected at first; tick them if that is fine for you.
- **`bestFit`.** The line is saved with its current values and does not follow later edits. For a trend that does, try `movingAverage`.
- **`time`.** There is no time axis. Labels appear as written and evenly spaced. For dates in a table, `group: day`, `week` or `month` often does what you want.
- **`width`.** Prism charts are as wide as the note. Set `height` instead.
- **Colors** come from your theme. Colors from the settings of Charts and `transparency` are not carried over.
- **`window.renderChart` in DataviewJS** is not converted. Charts over many notes work without code in Prism, see [Charts from frontmatter](frontmatter-charts.md).

## Which one should I use?

Keep Charts if it does what you need. It is small and focused, and it has a form for building a chart that some people prefer.

Prism is worth a look if you want charts from the frontmatter of many notes or from CSV files, calendar heatmaps, timelines and maps, views that filter each other, or an AI agent that checks its own charts. It is a larger plugin and runs every block in a sandbox.

Something converted badly? [Open an issue](https://github.com/floorianmb/prism-viz/issues) with the original block.
