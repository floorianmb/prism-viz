---
tags: [prism, template]
---
# Reading year

Every book is one row in the table at the bottom. Add a row and all views follow. Click a genre to filter the book list, click it again to see everything.

```viz chart title="Finished this year"
type: kpi
source: ^books
goal: 24
```

```viz chart title="Pages per month"
type: bar
source: ^books
x: Finished
y: Pages
group: month
height: 220
```

```viz chart title="Genres · click to filter"
type: doughnut
source: ^books
x: Genre
aggregate: count
select: genre
height: 240
```

```viz table title="Books, best first"
source: ^books
columns: [Book, Genre, Pages, Rating]
filter: { Genre: $shared.genre }
sort: -Rating
```

```viz chart title="What I read when"
type: timeline
source: ^books
x: Book
start: Started
end: Finished
series: Genre
```

## Book log

Replace the sample rows with your own books. Change `goal: 24` in the first block to your own goal.

| Book | Genre | Started | Finished | Pages | Rating |
| --- | --- | --- | --- | ---: | ---: |
| Piranesi | Fantasy | 2026-01-03 | 2026-01-11 | 245 | 5 |
| Deep Work | Non-fiction | 2026-01-12 | 2026-01-29 | 296 | 4 |
| Dune | Sci-fi | 2026-02-01 | 2026-02-27 | 612 | 5 |
| The Hobbit | Fantasy | 2026-03-02 | 2026-03-12 | 310 | 4 |
| Atomic Habits | Non-fiction | 2026-03-10 | 2026-03-28 | 320 | 3 |
| Project Hail Mary | Sci-fi | 2026-04-01 | 2026-04-13 | 476 | 5 |
| The Name of the Rose | Crime | 2026-04-15 | 2026-05-16 | 536 | 4 |
| Circe | Fantasy | 2026-05-18 | 2026-05-31 | 393 | 4 |
| Sapiens | Non-fiction | 2026-06-02 | 2026-06-28 | 443 | 4 |
| Foundation | Sci-fi | 2026-07-01 | 2026-07-08 | 255 | 3 |
| And Then There Were None | Crime | 2026-07-09 | 2026-07-13 | 272 | 5 |
| The Dispossessed | Sci-fi | 2026-07-15 | 2026-08-02 | 387 | 5 |
| Jonathan Strange & Mr Norrell | Fantasy | 2026-08-04 | 2026-09-14 | 782 | 4 |
| Gone Girl | Crime | 2026-09-16 | 2026-09-27 | 415 | 3 |
| Quiet | Non-fiction | 2026-10-01 | 2026-10-19 | 333 | 4 |
| The Martian | Sci-fi | 2026-10-20 | 2026-10-28 | 369 | 5 |
| The Big Sleep | Crime | 2026-11-02 | 2026-11-08 | 231 | 4 |
| Thinking, Fast and Slow | Non-fiction | 2026-11-10 | 2026-12-12 | 499 | 3 |

^books
