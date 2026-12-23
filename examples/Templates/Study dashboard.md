---
tags: [prism, template]
---
# Study dashboard

Countdown, credits and study time for one semester. Everything comes from the two tables and the task list in this note.

```viz title="Next exams"
<div id="cards" class="grid"></div>
<script>
async function draw() {
  const day = 864e5;
  const now = new Date(new Date().toLocaleDateString("sv-SE")).getTime();
  const exams = (await prism.note()).table("^exams")
    .map((e) => ({ name: e.Course, date: String(e.Exam), left: Math.round((new Date(e.Exam) - now) / day) }))
    .filter((e) => e.left >= 0)
    .sort((a, b) => a.left - b.left);
  cards.replaceChildren(...exams.map((e) => {
    const card = document.createElement("div");
    card.className = "card";
    for (const [cls, text] of [["label", e.name], ["kpi", e.left === 0 ? "Today" : e.left + (e.left === 1 ? " day" : " days")], ["caption", e.date]]) {
      card.append(Object.assign(document.createElement("div"), { className: cls, textContent: text }));
    }
    return card;
  }));
  if (!exams.length) cards.textContent = "No exams ahead.";
}
prism.onNoteChange(draw);
draw();
</script>
```

```viz chart title="Study hours per week"
type: bar
source: ^sessions
x: Date
y: Hours
series: Course
group: week
stacked: true
goal: 15
height: 260
```

```viz chart title="Hours per course so far"
type: hbar
source: ^sessions
x: Course
y: Hours
aggregate: sum
sort: -Hours
height: 200
```

```viz chart title="Credits this semester"
type: kpi
source: ^exams
y: Credits
```

## To do

- [ ] Statistics: old exam 2024 📅 2027-01-22
- [ ] Databases: normal forms summary 📅 2027-01-20
- [ ] Marketing: case study slides 📅 2027-01-27
- [ ] Software Engineering: hand in sprint report 📅 2027-01-25
- [x] Statistics: formula sheet 📅 2027-01-10

```viz table title="Open tasks by due date"
source: tasks
filter: { note: "Study dashboard", done: false }
columns: [text, due]
sort: due
```

## Exams

Replace the sample rows, here and in the study log.

| Course | Exam | Credits |
| --- | --- | ---: |
| Statistics | 2027-02-03 | 6 |
| Databases | 2027-02-08 | 5 |
| Marketing | 2027-02-15 | 4 |
| Software Engineering | 2027-02-19 | 6 |

^exams

## Study log

| Date | Course | Hours |
| --- | --- | ---: |
| 2026-11-02 | Software Engineering | 0.5 |
| 2026-11-02 | Statistics | 1 |
| 2026-11-03 | Databases | 1 |
| 2026-11-04 | Software Engineering | 1 |
| 2026-11-05 | Software Engineering | 0.5 |
| 2026-11-06 | Software Engineering | 0.5 |
| 2026-11-07 | Software Engineering | 0.5 |
| 2026-11-09 | Databases | 1.5 |
| 2026-11-10 | Software Engineering | 1 |
| 2026-11-11 | Statistics | 1 |
| 2026-11-12 | Statistics | 2 |
| 2026-11-13 | Databases | 1.5 |
| 2026-11-14 | Software Engineering | 1.5 |
| 2026-11-16 | Statistics | 2 |
| 2026-11-16 | Databases | 1 |
| 2026-11-17 | Software Engineering | 0.5 |
| 2026-11-18 | Databases | 1 |
| 2026-11-19 | Statistics | 1.5 |
| 2026-11-19 | Software Engineering | 1 |
| 2026-11-20 | Software Engineering | 1.5 |
| 2026-11-21 | Software Engineering | 1 |
| 2026-11-23 | Statistics | 1 |
| 2026-11-24 | Marketing | 1 |
| 2026-11-25 | Software Engineering | 0.5 |
| 2026-11-26 | Software Engineering | 0.5 |
| 2026-11-27 | Statistics | 2 |
| 2026-11-27 | Marketing | 1 |
| 2026-11-28 | Software Engineering | 1.5 |
| 2026-11-30 | Marketing | 1 |
| 2026-12-01 | Software Engineering | 2 |
| 2026-12-02 | Databases | 0.5 |
| 2026-12-03 | Software Engineering | 2 |
| 2026-12-04 | Marketing | 0.5 |
| 2026-12-05 | Statistics | 2 |
| 2026-12-05 | Databases | 1 |
| 2026-12-07 | Software Engineering | 0.5 |
| 2026-12-08 | Marketing | 0.5 |
| 2026-12-08 | Statistics | 1 |
| 2026-12-09 | Databases | 1 |
| 2026-12-10 | Databases | 2 |
| 2026-12-11 | Databases | 1 |
| 2026-12-11 | Marketing | 1 |
| 2026-12-12 | Software Engineering | 1.5 |
| 2026-12-14 | Databases | 1 |
| 2026-12-15 | Databases | 1 |
| 2026-12-15 | Marketing | 0.5 |
| 2026-12-16 | Software Engineering | 2 |
| 2026-12-16 | Marketing | 1 |
| 2026-12-17 | Marketing | 0.5 |
| 2026-12-18 | Software Engineering | 0.5 |
| 2026-12-18 | Statistics | 2.5 |
| 2026-12-19 | Databases | 2 |
| 2026-12-21 | Databases | 1 |
| 2026-12-22 | Statistics | 1 |
| 2026-12-23 | Statistics | 1.5 |
| 2026-12-28 | Statistics | 1 |
| 2026-12-29 | Databases | 2 |
| 2026-12-29 | Software Engineering | 2 |
| 2026-12-30 | Statistics | 3 |
| 2026-12-30 | Databases | 2.5 |
| 2026-12-31 | Software Engineering | 1.5 |
| 2027-01-01 | Databases | 1.5 |
| 2027-01-01 | Statistics | 1 |
| 2027-01-02 | Databases | 1 |
| 2027-01-02 | Statistics | 1.5 |
| 2027-01-04 | Statistics | 1 |
| 2027-01-05 | Databases | 1 |
| 2027-01-05 | Software Engineering | 2 |
| 2027-01-06 | Software Engineering | 1 |
| 2027-01-06 | Marketing | 1 |
| 2027-01-07 | Statistics | 2.5 |
| 2027-01-08 | Marketing | 0.5 |
| 2027-01-09 | Marketing | 0.5 |
| 2027-01-11 | Software Engineering | 2.5 |
| 2027-01-12 | Databases | 1 |
| 2027-01-12 | Statistics | 2.5 |
| 2027-01-13 | Software Engineering | 2.5 |
| 2027-01-13 | Statistics | 1 |
| 2027-01-14 | Software Engineering | 1.5 |
| 2027-01-14 | Marketing | 1.5 |
| 2027-01-15 | Statistics | 3.5 |
| 2027-01-15 | Databases | 1 |
| 2027-01-16 | Marketing | 1 |

^sessions
