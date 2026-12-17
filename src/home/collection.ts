import { TFile, TFolder } from "obsidian";
import type PrismPlugin from "../../main";
import type { Memory, Tile } from "./model";
import { daysBetween, dueTasks, localDay, prose, validDay, wordCount } from "./planner";
import { action, line } from "./ui";

// Browsing position belongs to the open card, never to the package or saved settings.
const browsing = new WeakMap<Memory, { today?: string; month?: Date; selected?: string; picked?: string; shown?: number; scroll?: number }>();
type Due = ReturnType<typeof dueTasks>;
const taskCache = new WeakMap<TFile, { mtime: number; items: Promise<Due>; positions: unknown }>();
/** Due date beside a task, shared by Agenda and Open tasks so overdue looks the same in both. */
export function dueChip(el: HTMLElement, day: string, today: string) {
	const delta = daysBetween(today, day);
	const date = new Date(day + "T12:00:00");
	const when =
		delta === 0
			? "Today"
			: delta === 1
				? "Tomorrow"
				: date.toLocaleDateString(undefined, {
						month: "short",
						day: "numeric",
						year: today.slice(0, 4) !== day.slice(0, 4) ? "numeric" : undefined,
					});
	el.createSpan({ cls: delta < 0 ? "ph-due is-late" : "ph-due", text: when });
	return { late: delta < 0, when };
}
// `nav` keeps "Show more" open and the list scrolled when the card is redrawn after a vault change.
async function agenda(
	p: PrismPlugin,
	el: HTMLElement,
	files: TFile[],
	today: string,
	range: number,
	nav: { shown?: number; scroll?: number }
) {
	const { metadataCache, vault, workspace } = p.app;
	const list = el.createDiv("ph-agenda");
	const status = el.createDiv({ cls: "ph-hint", text: "Checking due dates…", attr: { role: "status" } });
	const rows: (Due[number] & { file: TFile })[] = [];
	let failed = 0;
	const candidates = files.filter((f) => metadataCache.getFileCache(f)?.listItems?.some((i) => i.task === " "));
	for (let i = 0; i < candidates.length; i += 8) {
		if (!status.isConnected) return;
		await Promise.all(
			candidates.slice(i, i + 8).map(async (file) => {
				const cache = metadataCache.getFileCache(file);
				if (!cache) return;
				let entry = taskCache.get(file);
				if (!entry || entry.mtime !== file.stat.mtime || entry.positions !== cache.listItems) {
					entry = {
						mtime: file.stat.mtime,
						positions: cache.listItems,
						items: vault.cachedRead(file).then((text) => dueTasks(text, cache)),
					};
					taskCache.set(file, entry);
				}
				try {
					for (const item of await entry.items) if (daysBetween(today, item.day) <= range) rows.push({ ...item, file });
				} catch {
					failed++;
					taskCache.delete(file);
				}
			})
		);
	}
	rows.sort((a, b) => a.day.localeCompare(b.day) || a.file.path.localeCompare(b.file.path) || a.line - b.line);
	if (!status.isConnected) return;
	let offset = 0;
	function page(count: number) {
		for (const row of rows.slice(offset, offset + count)) {
			const title = row.title || row.file.basename;
			const b = action(
				list,
				title,
				"circle",
				() => workspace.getLeaf("tab").openFile(row.file, { eState: { line: row.line } }),
				"ph-note"
			);
			b.title = title + " · " + row.day + " · " + row.file.path;
			const { late, when } = dueChip(b, row.day, today);
			b.setAttribute("aria-label", title + ", " + (late ? "Overdue, " : "") + when);
		}
		offset += count;
		if (offset < rows.length) {
			const more = action(
				list,
				"Show more",
				"chevron-down",
				() => {
					more.remove();
					nav.shown = offset + 20;
					page(20);
				},
				"ph-note"
			);
		}
	}
	page(Math.max(20, nav.shown ?? 0));
	list.scrollTop = nav.scroll ?? 0;
	list.onscroll = () => (nav.scroll = list.scrollTop);
	const late = rows.filter((r) => r.day < today).length;
	const due = rows.filter((r) => r.day === today).length;
	status.setText(
		(rows.length
			? [
					late ? late + " overdue" : "",
					due ? due + " today" : "",
					rows.length > late + due ? rows.length - late - due + " upcoming" : "",
				]
					.filter(Boolean)
					.join(" · ")
			: "No tasks due. Add 📅 YYYY-MM-DD to a checkbox.") + (failed ? " · " + failed + " notes unavailable" : "")
	);
}

function goal(el: HTMLElement, target: number, unit: string) {
	const row = line(el);
	row.addClass("ph-goal");
	const meter = row.createDiv({
		cls: "ph-ring",
		attr: { role: "progressbar", "aria-label": unit, "aria-valuemin": "0", "aria-valuemax": String(target) },
	});
	const info = row.createDiv();
	const count = info.createDiv("ph-number");
	const caption = info.createDiv("ph-hint");
	return (n: number) => {
		const pct = Math.min(100, Math.floor((100 * n) / target));
		meter.setCssProps({ "--ph-fill": pct + "%" });
		meter.setAttribute("aria-valuenow", String(Math.min(n, target)));
		meter.setText(pct + "%");
		count.setText(n.toLocaleString() + " / " + target.toLocaleString());
		caption.setText(
			n >= target
				? unit === "pages"
					? "Book finished"
					: "Goal reached"
				: (target - n).toLocaleString() + " " + (target - n === 1 ? unit.slice(0, -1) : unit) + " left"
		);
	};
}

export function collection(p: PrismPlugin, el: HTMLElement, w: Tile, state: Memory, store: () => void) {
	const { vault, workspace } = p.app;
	const now = new Date(),
		today = localDay(now),
		target = w.target ?? 1;
	const nav = browsing.get(state) ?? {};
	browsing.set(state, nav);
	const hint = (text: string) => el.createDiv({ cls: "ph-hint", text });
	const prefix = w.folder ? w.folder + "/" : "";
	const files = () => vault.getMarkdownFiles().filter((f) => f.path.startsWith(prefix));
	const dated = (day: string) => vault.getFileByPath(prefix + day + ".md");
	const open = (file: TFile) => workspace.getLeaf("tab").openFile(file);
	const create = async (day: string) => {
		if (!validDay(day)) throw new Error("Choose a valid date.");
		if (w.folder && !(vault.getAbstractFileByPath(w.folder) instanceof TFolder))
			throw new Error("Choose an existing folder in widget settings.");
		await open(dated(day) ?? (await vault.create(prefix + day + ".md", "")));
	};
	switch (w.kind) {
		case "agenda":
			void agenda(p, el, files(), today, target, nav).catch(() => hint("Could not read due dates."));
			break;
		case "calendar": {
			if (nav.today !== today) {
				nav.month = now;
				nav.selected = today;
				nav.today = today;
			}
			const bar = line(el);
			bar.addClass("ph-month");
			const name = bar.createEl("strong", { attr: { "aria-live": "polite" } });
			const grid = el.createDiv("ph-calendar");
			const footer = el.createDiv("ph-calendar-footer");
			const choose = (day: string) => {
				nav.selected = day;
				footer.empty();
				for (const button of Array.from(grid.querySelectorAll("button")))
					button.setAttribute("aria-pressed", String(button.dataset.day === day));
				const f = dated(day);
				const label = new Date(day + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
				action(
					footer,
					(f ? "Open note · " : "Create note · ") + label,
					f ? "file-text" : "file-plus",
					() => (f ? open(f) : create(day)),
					"ph-note"
				);
			};
			function render(month: Date) {
				nav.month = month;
				const year = month.getFullYear(),
					m = month.getMonth();
				name.setText(month.toLocaleDateString(undefined, { month: "long", year: "numeric" }));
				grid.empty();
				for (let i = 0; i < 7; i++)
					grid.createSpan({ text: new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: "narrow" }) });
				for (let i = 0; i < (new Date(year, m, 1).getDay() + 6) % 7; i++) grid.createSpan();
				for (let i = 1; i <= new Date(year, m + 1, 0).getDate(); i++) {
					const date = new Date(year, m, i),
						day = localDay(date),
						file = dated(day);
					const b = action(grid, String(i), "", () => (file ? open(file) : choose(day)), "ph-day");
					b.dataset.day = day;
					b.title = date.toLocaleDateString(undefined, { dateStyle: "full" }) + (file ? " · Open note" : " · Select date");
					b.setAttribute("aria-label", b.title);
					if (day === today) b.setAttribute("aria-current", "date");
					if (file) b.addClass("has-note");
				}
				const start = localDay(new Date(year, m, 1));
				choose(
					nav.selected?.slice(0, 7) === start.slice(0, 7) ? nav.selected : today.slice(0, 7) === start.slice(0, 7) ? today : start
				);
			}
			function move(step: number) {
				const month = nav.month ?? now;
				const next = new Date(month.getFullYear(), month.getMonth() + step, 1);
				if (validDay(localDay(next))) render(next);
			}
			action(bar, "Previous month", "chevron-left", () => move(-1), "ph-icon");
			action(
				bar,
				"Today",
				"",
				() => {
					nav.selected = today;
					render(now);
				},
				"ph-filter"
			);
			action(bar, "Next month", "chevron-right", () => move(1), "ph-icon");
			render(nav.month ?? now);
			break;
		}
		case "memory": {
			const recent = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
			const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
			const hits = files().filter(
				(f) =>
					validDay(f.basename) &&
					f.basename < today &&
					(f.basename.slice(4) === today.slice(4) ||
						f.basename === localDay(recent) ||
						(lastMonth.getDate() === now.getDate() && f.basename === localDay(lastMonth)))
			);
			hits.sort((a, b) => b.basename.localeCompare(a.basename));
			const list = el.createDiv("ph-agenda");
			for (const file of hits) {
				const label =
					file.basename === localDay(recent)
						? "Last week"
						: file.basename === localDay(lastMonth)
							? "Last month"
							: file.basename.slice(0, 4);
				const btn = action(list, label, "history", () => open(file), "ph-note");
				btn.createSpan({ cls: "ph-hint", text: file.basename });
				btn.title = file.path;
			}
			if (!hits.length)
				hint("No matching daily notes. Pick a folder with YYYY-MM-DD.md notes from last week, month or previous years.");
			break;
		}
		case "countdown": {
			const day = w.date!;
			const delta = daysBetween(today, day);
			const row = line(el);
			row.addClass("ph-deadline");
			row.createDiv({ cls: "ph-value", text: delta === 0 ? "Today" : String(Math.abs(delta)) });
			if (delta) row.createSpan({ text: (Math.abs(delta) === 1 ? "day" : "days") + (delta > 0 ? " left" : " ago") });
			hint(new Date(day + "T12:00:00").toLocaleDateString(undefined, { dateStyle: "full" }));
			break;
		}
		case "writing": {
			const file = w.note ? vault.getFileByPath(w.note) : dated(today);
			if (w.note && file?.extension !== "md") {
				hint("Choose an available Markdown note in widget settings.");
				break;
			}
			const show = goal(el, target, "words");
			if (file) {
				void vault
					.cachedRead(file)
					.then((text) => show(wordCount(text)))
					.catch(() => hint("Note unavailable."));
				action(el, file.basename, "pen-line", () => open(file), "ph-note").title = file.path;
			} else {
				show(0);
				action(el, "Create today’s note", "file-plus", () => create(today), "ph-note");
			}
			break;
		}
		case "book": {
			if (w.text) el.createDiv({ cls: "ph-book", text: w.text });
			const show = goal(el, target, "pages");
			const bar = line(el);
			bar.addClass("ph-pages");
			const input = bar.createEl("input", {
				type: "number",
				attr: { min: "0", max: String(target), "aria-label": "Current page", title: "Current page" },
			});
			const update = (n: number) => {
				const page = Math.max(0, Math.min(target, Math.round(Number.isFinite(n) ? n : 0)));
				input.value = String(page);
				show(page);
				return page;
			};
			const save = (n: number) => {
				state.count = update(n);
				store();
			};
			input.onchange = () => save(Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : (state.count ?? 0));
			input.onkeydown = (e) => {
				if (e.key === "Enter") input.blur();
			};
			action(bar, "Previous page", "minus", () => save(input.valueAsNumber - 1), "ph-icon");
			action(bar, "Next page", "plus", () => save(input.valueAsNumber + 1), "ph-icon");
			action(bar, "+10", "", () => save(input.valueAsNumber + 10), "ph-filter");
			update(state.count ?? 0);
			break;
		}
		case "spotlight": {
			const pool = w.note ? [] : files();
			let current = w.note ? vault.getFileByPath(w.note) : pool.find((f) => f.path === nav.picked);
			const display = el.createDiv("ph-spotlight");
			function pick(random = false) {
				if (!current || random) {
					const choices = random ? pool.filter((f) => f !== current) : pool;
					current = choices[Math.floor(Math.random() * choices.length)];
				}
				display.empty();
				if (!current || current.extension !== "md") {
					display.createDiv({ cls: "ph-hint", text: "Choose an available Markdown note or folder." });
					return;
				}
				const file = current;
				nav.picked = file.path;
				action(display, file.basename, "file-text", () => open(file), "ph-note").title = file.path;
				const excerpt = display.createDiv("ph-excerpt");
				void vault
					.cachedRead(file)
					.then((text) => excerpt.setText(prose(text).slice(0, 350) || "No text to preview."))
					.catch(() => excerpt.setText("Note unavailable."));
			}
			pick();
			if (pool.length > 1) action(el, "Another note", "shuffle", () => pick(true), "ph-note");
			break;
		}
	}
}
