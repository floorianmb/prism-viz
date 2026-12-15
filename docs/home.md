# Prism Home, Studio and Live Documents

## Build a dashboard

Click the house in the ribbon or run **Prism → Open home**. Pick **Widgets** to browse the collection. Use the eye to preview a widget. Click to add it at the end or drag it to a card to insert it there. On a narrow screen, use the close button to return to the dashboard.

In **Edit**, drag a grip to reorder. With the grip focused, use the arrow keys. The menu also offers **Move earlier** and **Move later**. Use the sliders button to change the title, width, accent and widget-specific fields. **Undo** walks back up to 25 layout changes during the session. It does not undo actions inside a widget or changes to your notes. Use the palette to choose a color scheme, a cover image from the vault or the default landscape, and optional startup behavior.

- **Open tasks** shows up to four unchecked tasks from the most recently edited notes. Click one to open its source. **Recent notes** and **Shortcuts** open a new tab.
- **Quick capture** creates a new note only when you choose Save. **Daily notebook** opens or creates YYYY-MM-DD.md in a chosen folder. It works independently of the Daily Notes plugin.
- **Vault activity** counts each Markdown file once on its most recent edit date. It cannot reconstruct earlier sessions.
- **Focus timer**, **Daily reading**, **Water break** and **Scratchpad** keep their data in plugin settings. The timer uses a deadline. Finish notifications require an open dashboard. **Local time** and **Reminder** show a clock and your own message.
- **Weekly progress** uses manual label/value pairs or up to ten numeric properties, ordered by the last edit to each note. Bars represent magnitude. Negative values are marked in red.
- **Note view** follows a declarative chart or table in this vault. Use **Pin saved view** in Studio. A stable fence id keeps a pin attached when other blocks move. Without an id the pin uses the block's position among viz blocks.
- **Custom widget** runs inline HTML, CSS and JavaScript in a sandbox without a vault bridge. It resets on reload, including after layout changes. Only run code from authors you trust.

## Edit, present and share

Open example **19 Cross-filter**. Use the block menu → **Edit in Studio** or run **Prism → Open Studio**. Adjust settings and inspect the preview. Apply changes to rewrite the selected body as YAML. Comments and formatting inside the body can be lost. In source mode you can undo with the editor. Studio handles declarative charts and tables. Use an agent for arbitrary JavaScript.

Choose **Export live document** to preview an offline HTML file. Change the genre in the example and watch the other views update. **Focus** hides prose and data tables. **Reset filters** clears linked selections. Save beside the note and open the file in a browser. The reader contains a snapshot of supported views, simple prose and Markdown tables. It does not sync changes back. Review the data before sharing. All table rows are included, even hidden or filtered ones. Vault queries, attachments, custom scripts, maps and external data sources are excluded.

Choose **Share as template** in the preview to save just the supported views with their data as a reusable note package. Markdown tables become inline rows. Use **Export widget** or **Share dashboard** in Home to share a widget or layout. These packages omit saved progress, drafts, cover images and note contents. Configured values, text, paths and custom code remain visible. Review the displayed JSON.

Open **Home → Widgets → Community** for two starter layouts, two interactive notes and packages found in the vault. Or use **Import** to choose a local file. Review it before adding it. A note package creates a fresh Markdown file. A layout can be appended or replace the current one. Custom code only starts after confirmation. The collection is local. No account, online marketplace, uploads, downloads or server-side moderation are involved.

## Agent workflow

Choose **Ask agent** or **Remix with agent**. Describe the behavior you want, copy the brief, then give it to Codex or another agent. The agent can place a .prism.json file in the vault. Reopen Community to see it. There is no API key or automatic model call. The [agent reference](../skill/reference.md) lists the supported fields and constraints.

## Design references

The interaction ideas came from public Obsidian community examples, including the [Komorebi dashboard remix](https://www.reddit.com/r/ObsidianMD/comments/1vnux2z/my_obsidian_dashboard_home_page/), [clickable habit tracker](https://www.reddit.com/r/ObsidianMD/comments/1q60b90/built_a_little_embeddable_habit_tracker_for_my/), [Obsidget gallery](https://www.reddit.com/r/ObsidianMD/comments/1qeiuuf/new_plugin_obsidget_an_interactive_gallery_with/) and [personal organization workflow](https://www.reddit.com/r/ObsidianMD/comments/1xm7pub/loving_obsidian_as_it_lets_me_organize_my_life/). The widget implementations, artwork and layouts are original. Prism reuses its bundled chart renderer and existing dependencies. See THIRD_PARTY_LICENSES.txt.
