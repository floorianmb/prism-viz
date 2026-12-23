---
tags: [prism, template]
---
# Monthly budget

Where the money should go, and where it went. Both tables are yours to edit; amounts stay in this note. Change the 1650 to your own monthly limit.

```viz chart title="The plan"
type: sankey
source: ^plan
from: From
to: To
y: Amount
height: 340
```

```viz chart title="Spending per month"
type: bar
source: ^spending
x: Date
y: Amount
series: Category
group: month
stacked: true
lines:
  - { y: 1650, label: Limit }
height: 280
```

```viz chart title="Totals without rent · click a category"
type: hbar
source: ^spending
filter: { Category: [Groceries, Eating out, Transport, Fun] }
x: Category
y: Amount
aggregate: sum
sort: -Amount
select: category
height: 200
```

```viz table title="Entries"
source: ^spending
filter: { Category: $shared.category }
sort: -Date
pageSize: 8
```

## Plan

| From | To | Amount |
| --- | --- | ---: |
| Salary | Income | 2100 |
| Side job | Income | 350 |
| Income | Home | 1230 |
| Income | Life | 420 |
| Income | Savings | 800 |
| Home | Rent | 920 |
| Home | Groceries | 310 |
| Life | Eating out | 150 |
| Life | Transport | 80 |
| Life | Fun | 190 |
| Savings | Emergency fund | 300 |
| Savings | Travel | 500 |

^plan

## Spending

| Date | Category | Amount |
| --- | --- | ---: |
| 2026-07-01 | Rent | 920 |
| 2026-07-09 | Groceries | 249 |
| 2026-07-14 | Eating out | 183 |
| 2026-07-18 | Transport | 53 |
| 2026-07-23 | Fun | 181 |
| 2026-08-01 | Rent | 920 |
| 2026-08-09 | Groceries | 263 |
| 2026-08-14 | Eating out | 185 |
| 2026-08-18 | Transport | 70 |
| 2026-08-23 | Fun | 155 |
| 2026-09-01 | Rent | 920 |
| 2026-09-09 | Groceries | 272 |
| 2026-09-14 | Eating out | 201 |
| 2026-09-18 | Transport | 54 |
| 2026-09-23 | Fun | 154 |
| 2026-10-01 | Rent | 920 |
| 2026-10-09 | Groceries | 325 |
| 2026-10-14 | Eating out | 189 |
| 2026-10-18 | Transport | 84 |
| 2026-10-23 | Fun | 219 |
| 2026-11-01 | Rent | 920 |
| 2026-11-09 | Groceries | 356 |
| 2026-11-14 | Eating out | 10 |
| 2026-11-18 | Transport | 117 |
| 2026-11-23 | Fun | 99 |
| 2026-12-01 | Rent | 920 |
| 2026-12-09 | Groceries | 430 |
| 2026-12-14 | Eating out | 120 |
| 2026-12-18 | Transport | 114 |
| 2026-12-23 | Fun | 197 |

^spending
