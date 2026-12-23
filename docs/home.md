# Prism Home, Studio and Live Documents

## Build a dashboard

Click the house in the ribbon or run **Prism → Open home**. Pick **Widgets** to browse the collection. Use the eye to preview a widget. Click to add it at the end or drag it to a card to insert it there. On a narrow screen, use the close button to return to the dashboard.

Click the sliders on a widget to edit it directly. The preview shows unsaved changes. Choose **Save** or **Cancel**. In **Edit**, drag a grip to reorder. With the grip focused, use the arrow keys. The menu also offers **Move earlier** and **Move later**. Choose Small, Medium or Full for one, two or all columns on wide screens. **Undo** walks back up to 25 layout changes during the session, including progress a widget's new settings reset. It does not undo actions inside a widget or changes to your notes. When Home settings arrive from another device, Home shows them and Undo starts over. Text you are typing in a card is kept. A card made by a newer Prism version keeps its settings and says it needs an update. You can still move or remove it. Use the palette to choose a color scheme, a cover image from the vault or the default landscape, and optional startup behavior.

- **Open tasks** shows up to four unchecked tasks from the most recently edited notes, without Tasks plugin markers, and with the due date as in Agenda. Click one to open its source. **Recent notes** and **Shortcuts** open a new tab.
- **Quick capture** creates a new note only when you choose Save. **Daily notebook** opens or creates YYYY-MM-DD.md in a chosen folder. It works independently of the Daily Notes plugin.
- **Vault activity** counts each Markdown file once on its most recent edit date. It cannot reconstruct earlier sessions.
- **Focus timer**, **Daily reading**, **Water break** and **Scratchpad** keep their data in plugin settings. **Water break** starts over at midnight. Turn off **Start over each day** in its settings to keep counting. The timer uses a deadline. Finish notifications require an open dashboard. **Local time** and **Reminder** show a clock and your own message.
- **Weekly progress** uses manual label/value pairs or up to ten numeric properties, ordered by the last edit to each note. Bars represent magnitude. Negative values are marked in red.
- **Note view** follows a declarative chart or table in this vault. Use **Pin saved view** in Studio. A stable fence id keeps a pin attached when other blocks move. Without an id the pin uses the block's position among viz blocks.
- **Custom widget** runs inline HTML, CSS and JavaScript in a sandbox without a vault bridge. A widget that tries to open another page is reloaded, and stopped after three attempts. It resets on reload, including after layout changes. Only run code from authors you trust.

## Additions in Widgets → New

Select **Community → Day planner** for a six-card layout or add individual cards. Saved layouts stay in place until you change them.

- **Month calendar** marks daily notes named YYYY-MM-DD.md in a single folder (default vault root). Open a marked date directly. Select a blank date, then click **Create note** to create an empty file. The week starts on Monday.
- **Agenda** reads unchecked tasks with a due date such as `- [ ] Call Alex 📅 2026-12-21` or `- [ ] Call Alex [due:: 2026-12-21]`. It includes overdue tasks, today and the next 1–365 days (default 7). Choose a folder to limit the scope. Click a row to open the original task. Recurrence rules and custom statuses are outside its scope.
- **Countdown** starts with January 1 next year. Change the title and event date to see days left or days since the event.
- **Writing goal** counts the words currently in today's dated note or a selected Markdown file. The estimate skips frontmatter and fenced code. It measures the whole document, including text from previous days.
- **Currently reading** tracks one book per card. Set the title and total pages, then enter your current page or use the step buttons. Changing the book title resets progress. Packages contain the title and page total. Your page stays local.
- **On this day** looks for matching dated filenames from prior years, one calendar month ago and one week ago. The optional folder includes subfolders.
- **Note spotlight** shows a plain-text excerpt. Pin a note or shuffle within a folder. A random selection stays local. Pinned paths travel with a package.
- **[Now playing](spotify.md)** shows the current song from the Spotify desktop app on macOS. Start a song there, then add this card. If macOS asks, allow Obsidian to control Spotify.
- **Music player** plays local audio files in your vault. Select a folder and track, then press Play. Playback stops when Home closes or you remove the widget. Audio support depends on your device. Packages contain folder settings only.

## Edit, present and share

Open example **19 Cross-filter**. Use the sliders button **Edit in Studio** or run **Prism → Open Studio**. Adjust settings and inspect the preview. Apply changes to rewrite the selected body: YAML stays YAML, JSON stays JSON, keys keep their order and rows stay one per line. Blocks inside list items keep their indentation; blocks inside quotes and callouts cannot be edited in Studio. **Apply and pin** also adds it to Home in the same step. Open **Trends and grouping** for date gaps, totals and moving averages on compatible charts. Comments and formatting inside the body can be lost. In source mode you can undo with the editor. Studio handles declarative charts and tables. Use an agent for arbitrary JavaScript.

Choose **Export live document** to preview an offline HTML file. Change the genre in the example and watch the other views update. **Focus** hides prose and data tables. **Reset filters** clears linked selections. Save beside the note and open the file in a browser. The reader contains a snapshot of supported views, prose, lists, quotes and callouts, code blocks and Markdown tables. Images, embedded files and display formulas are left out, and the export dialog says how many. It does not sync changes back. The file ends with a small “Made with Prism for Obsidian” link; a checkbox in the export dialog turns it off, and Prism remembers your choice. Review the data before sharing. All table rows are included, even hidden or filtered ones. For a chart that reads a table of another note, that whole table is included and the dialog names the note. Vault queries, attachments, custom scripts, maps and external data sources are excluded.

Choose **Share as template** in the preview to save just the supported views with their data as a reusable note package. Markdown tables become inline rows. Use **Export widget** or **Share dashboard** in Home to share a widget or layout. These packages omit saved progress, drafts, cover images and note contents. Configured values, text, paths and custom code remain visible. Review the displayed JSON.

Open **Home → Widgets → Community** for three starter layouts, two interactive notes and packages found in the vault. Or use **Import** to choose a local file. Review it before adding it. Imported files stay in the collection, up to 24 packages. Packages in vault files are read from the file each time. A note package creates a fresh Markdown file. A layout can be appended or replace the current one. Custom code only starts after confirmation. The collection is local. No account, online marketplace, uploads, downloads or server-side moderation are involved.

## Agent workflow

Choose **Ask agent** or **Remix with agent**. Describe the behavior you want, copy the brief, then give it to Codex or another agent. The agent can place a .prism.json file in the vault. Reopen Community to see it. There is no API key or automatic model call. The [agent reference](../skill/reference.md) lists the supported fields and constraints.

## Design system for custom widgets

Prism supplies the outer card, title, padding, accent and theme. Standard HTML controls, text and figures inherit the same base styles as visualizations in notes. Prefer the built-in classes and skip global CSS resets. An explicit custom stylesheet can still override the defaults.

| Use | Built-in styles |
| --- | --- |
| Groups | `.stack`, `.row`, `.grid` |
| Values and explanations | `.kpi`, `.label`, `.muted` |
| Actions | `button.primary`, plain buttons, inputs, selects and progress |
| Theme | `--accent`, `--text-normal`, `--text-muted`, `--background-modifier-border` |

Add up to twelve named controls to a custom widget. Text, number and boolean values appear in its editor. Read them with `window.prismWidget` or bind plain text with `data-prism-text`. Code and height are under **Code and height**. **Run preview** explicitly runs edited code. Saving a widget runs its code on the dashboard. Review imported scripts before adding them.

```json
{"format":"prism-home/1","title":"Focus","widgets":[
  {"kind":"custom","title":"Daily focus","height":110,
   "controls":{"goal":{"label":"Target minutes","value":25}},
   "html":"<div class='stack'><span class='muted'>Minutes today</span><output class='kpi accent' data-prism-text='goal'></output></div>"}
]}
```

## Design references

The interaction ideas came from public Obsidian community examples, including the [Komorebi dashboard remix](https://www.reddit.com/r/ObsidianMD/comments/1vnux2z/my_obsidian_dashboard_home_page/), [clickable habit tracker](https://www.reddit.com/r/ObsidianMD/comments/1q60b90/built_a_little_embeddable_habit_tracker_for_my/), [Obsidget gallery](https://www.reddit.com/r/ObsidianMD/comments/1qeiuuf/new_plugin_obsidget_an_interactive_gallery_with/) and [personal organization workflow](https://www.reddit.com/r/ObsidianMD/comments/1xm7pub/loving_obsidian_as_it_lets_me_organize_my_life/). The widget implementations, artwork and layouts are original. Prism reuses its bundled chart renderer and existing dependencies. See THIRD_PARTY_LICENSES.txt.


The new collection draws on [calendar and task layouts](https://www.reddit.com/r/ObsidianMD/comments/1jsjevn/just_a_humble_dashboard_first_time_making_it_nice/), [daily task planning](https://www.reddit.com/r/ObsidianMD/comments/1vkl30l/how_do_you_manage_daily_tasks_in_obsidian_without/), [deadline visualization](https://www.reddit.com/r/ObsidianMD/comments/1tja6yv/it_started_out_as_a_way_to_visualize_deadlines/), [morning pages](https://www.reddit.com/r/ObsidianMD/comments/1xsy2o8/made_a_morning_pages_plugin_for_obsidian/), [reading trackers](https://www.reddit.com/r/ObsidianMD/comments/1y5tcw6/bases_vs_dataview_for_a_personal_reading_tracker/), [journal anniversaries](https://www.reddit.com/r/ObsidianMD/comments/1xjohfi/my_beloved_on_this_day_plugin_is_gone_seeking/), [note previews](https://www.reddit.com/r/ObsidianMD/comments/1y8buwh/wishing_for_widgets_android/) and [dashboards with local music](https://www.reddit.com/r/ObsidianMD/comments/1rynohv/gave_my_obsidian_vault_a_notionstyle_dashboard/). These examples informed the design. No Reddit code or assets are bundled.
