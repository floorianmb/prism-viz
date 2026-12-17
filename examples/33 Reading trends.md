# Reading trends

How steady is my reading habit? The bars show pages per day. The dashed line averages three days, including the day I skipped. Click a bar to jump to the log.

```viz chart title="Pages per day · three-day average"
type: bar
source: ^reading-log
x: Date
y: Pages
group: day
gaps: zero
movingAverage: 3
height: 255
options:
  scales:
    x:
      ticks: { maxTicksLimit: 5, maxRotation: 0 }
  interaction: { mode: index, intersect: false }
```

## Did I reach 200 pages?

The first seven days count toward the goal even though only the last seven are visible. The total reaches **214** on March 14.

```viz chart title="Total pages · last seven days"
type: area
source: ^reading-log
x: Date
y: Pages
group: day
gaps: zero
cumulative: true
limit: 7
goal: 200
height: 220
options:
  scales:
    y: { beginAtZero: true }
    x:
      ticks: { maxTicksLimit: 4, maxRotation: 0 }
```

## Which book did I read?

Both books count on March 13. Try changing `gaps: zero` to `gaps: break` for days with unknown activity. Use `gaps: skip` to omit March 11 entirely.

```viz chart title="Pages by book · last five days"
type: bar
source: ^reading-log
x: Date
y: Pages
series: Book
group: day
gaps: zero
stacked: true
limit: 5
height: 220
```

## Reading log

Edit a value and watch all three charts update. Use **Export CSV** on the first chart to see the moving average alongside the page counts.

| Date | Book | Pages |
| --- | --- | ---: |
| 2026-03-01 | Orbit | 8 |
| 2026-03-02 | Orbit | 16 |
| 2026-03-03 | Orbit | 6 |
| 2026-03-04 | Tide | 21 |
| 2026-03-05 | Tide | 12 |
| 2026-03-06 | Orbit | 24 |
| 2026-03-07 | Tide | 18 |
| 2026-03-08 | Orbit | 10 |
| 2026-03-09 | Tide | 27 |
| 2026-03-10 | Tide | 15 |
| 2026-03-12 | Orbit | 23 |
| 2026-03-13 | Orbit | 9 |
| 2026-03-13 | Tide | 8 |
| 2026-03-14 | Tide | 17 |

^reading-log
