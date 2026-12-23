# Charts from Markdown tables

A ` ```viz chart ` or ` ```viz table ` block can read a Markdown table and redraws as soon as you edit it. Give the table an id on its own line below it, then name it in `source`:

```md
| Item | Jan | Feb | Mar |
| --- | --- | --- | --- |
| Rent | 900 | 950 | 950 |
| Food | 310 | 290 | 340 |

^costs
```

| `source` | Table |
| --- | --- |
| `^costs` | the table with this id in the same note |
| `table:Costs` | the first table under this heading |
| `#0` | the first table of the note, `#1` the second |
| `"[[Budget#^costs]]"` | the table with this id in the note *Budget* |
| `"[[Budget#Costs]]"` | the first table under this heading in *Budget* |
| `"[[Budget]]"` | the first table of *Budget* |

## A table in another note

```viz chart
type: bar
source: "[[Budget#^costs]]"
```

- Write the link as in any note, in quotes. `"[[Budget]]^costs"` works too. If two notes share the name, use the path: `"[[Finance/Budget#^costs]]"`.
- The chart follows the other note while you edit it. A click on a bar opens that note at the row.
- Obsidian does not update links inside code blocks. If you rename the note, change the name in the block as well.
- Only blocks written in YAML can do this, and only for the one table they name. Blocks with HTML or JavaScript cannot read tables of other notes, so code you paste into a note never sees them.
- **Export live document** includes the whole table, not only the columns you see. The dialog names the notes it took tables from.

## Rows as series

Normally each column is a series and the first column holds the labels. With `layout: rows` it is the other way round: each row is a series, and the header has the labels. The table above then gives one line for rent and one for food, from January to March:

```viz chart
type: line
source: ^costs
layout: rows
```

The table is turned before anything else happens. `x`, `y`, `filter`, `sort` and `compute` therefore use the new columns, which are named after the first cell of each row: `y: [Rent]` shows only the rent. It also works in ` ```viz table `, with CSV files and with `rows`.

## Several rings

A `pie`, `doughnut` or `polarArea` chart draws one ring for each column you list: `y: [Jan, Feb]`. Without a list it shows one column.
