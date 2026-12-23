// "Prism: what's new": WHATS_NEW.md (live viz blocks of the new features), how
// to install the agent skill for this vault, then CHANGELOG.md. Opens once after
// Prism is installed or updated, and with the commands "Install agent skill" /
// "Show changelog".

import { FileSystemAdapter, ItemView, MarkdownRenderer, Platform, WorkspaceLeaf } from "obsidian";
import type PrismPlugin from "../main";
import { action, line } from "./home/ui";
import { communityNotes } from "./home/community";
import { reviewNote } from "./home/noteDialog";
import CHANGELOG from "../CHANGELOG.md";
import WHATS_NEW from "../WHATS_NEW.md";
import { PRISM_VERSION } from "./protocol";

export const GUIDE_VIEW_TYPE = "prism-guide";

export type GuideSection = "new" | "skill" | "changelog";

const REPO = "https://github.com/floorianmb/prism-viz.git";

/** Installation steps for the agent skill, with the commands filled in for this vault. */
function skillGuide(vaultPath: string | null): string {
	const vault = vaultPath ?? "<path to your vault>";
	const shell = Platform.isWin
		? [
				"```powershell",
				`$d = Join-Path $env:TEMP "prism-viz-$(Get-Random)"; git clone --depth 1 --branch ${PRISM_VERSION} ${REPO} $d 2>$null; if ($LASTEXITCODE -ne 0) { Remove-Item -Recurse -Force $d -ErrorAction SilentlyContinue; git clone --depth 1 ${REPO} $d }; node "$d\\scripts\\install-skill.mjs" --vault '${vault.replace(/'/g, "''")}'; Remove-Item -Recurse -Force $d`,
				"```",
			]
		: [
				"```bash",
				`d="$(mktemp -d)" && (git clone --depth 1 --branch ${PRISM_VERSION} ${REPO} "$d" 2>/dev/null || (rm -rf "$d" && git clone --depth 1 ${REPO} "$d")) && node "$d/scripts/install-skill.mjs" --vault '${vault.replace(/'/g, "'\\''")}' && rm -rf "$d"`,
				"```",
			];
	return [
		"# Install the agent skill",
		"",
		"The skill teaches Claude Code, Codex, Cursor, OpenCode, Antigravity and other agents to write viz blocks, lint them offline, render the note in Obsidian, read line-numbered errors and PNG snapshots, and fix them until the result is clean. The render script is bundled inside the skill.",
		"",
		"**Recommended — one command** (via [skills.sh](https://skills.sh), works across Claude Code, Codex, Cursor, OpenCode, Gemini CLI, Windsurf, Antigravity and more; needs [Node.js](https://nodejs.org)):",
		"",
		"```bash",
		"npx skills add floorianmb/prism-viz",
		"```",
		"",
		"**Claude Code plugin marketplace:**",
		"",
		"```bash",
		"claude plugin marketplace add floorianmb/prism-viz",
		"claude plugin install prism@prism-viz",
		"```",
		"",
		"**Manual install** (copies the skill to `~/.claude/skills/prism` and `~/.codex/skills/prism`, and places `prism-render.mjs` inside this vault's plugin folder):",
		"",
		vaultPath
			? "Needs [Node.js](https://nodejs.org) and git:"
			: "Open this page in Obsidian on your desktop to get the command with this vault's path filled in. Needs [Node.js](https://nodejs.org) and git:",
		"",
		...shell,
		"",
		"**Or let your agent install it:**",
		"",
		"```text",
		`Install the Prism agent skill with \`npx skills add floorianmb/prism-viz\` (or clone ${REPO} at tag ${PRISM_VERSION}, run \`node scripts/install-skill.mjs --vault "${vault}"\`, and delete the temporary folder).`,
		"```",
		"",
		"**Need a plain-text rules file in your vault?** Run *Prism: Generate agent rules* to write `PRISM.md` and a snippet for your `AGENTS.md` / `CLAUDE.md`.",
		"",
		"Open this page again any time with the command *Prism: Install agent skill*.",
	].join("\n");
}

export class PrismGuideView extends ItemView {
	private sections: Partial<Record<GuideSection, HTMLElement>> = {};
	private tabs = new Map<GuideSection, HTMLButtonElement>();
	private ready: Promise<void> | null = null;

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: PrismPlugin
	) {
		super(leaf);
	}

	getViewType() {
		return GUIDE_VIEW_TYPE;
	}

	getDisplayText() {
		return "Prism guide";
	}

	getIcon() {
		return "bot";
	}

	async onOpen() {
		this.ready ??= this.draw();
		await this.ready;
	}

	private async draw() {
		const adapter = this.app.vault.adapter;
		const vaultPath = adapter instanceof FileSystemAdapter ? adapter.getBasePath() : null;
		const el = this.contentEl;
		el.empty();
		el.addClass("prism-guide");
		const page = el.createDiv({ cls: "prism-guide-page markdown-rendered" });
		const tabs = line(page);
		tabs.addClass("ph-tabs");
		for (const [id, title] of [
			["new", "Start here"],
			["skill", "Agent setup"],
			["changelog", "Changelog"],
		] as const) {
			this.tabs.set(
				id,
				action(tabs, title, "", () => this.switchTo(id), "ph-option")
			);
		}
		this.sections.new = page.createDiv();
		this.sections.skill = page.createDiv();
		this.sections.changelog = page.createDiv();
		this.switchTo("new");
		const welcome = this.sections.new.createDiv("ph-welcome");
		welcome.createEl("h1", { text: "Make your notes interactive" });
		welcome.createEl("p", {
			text: "Build a dashboard, turn a table into a chart or share an interactive report. Start with a ready-made widget or try the sample below.",
		});
		const start = line(welcome);
		action(start, "Open home", "house", () => this.plugin.openHome(), "mod-cta");
		action(start, "Browse widgets", "layout-grid", () => this.plugin.openHome(true));
		const example = welcome.createDiv("ph-example");
		example.createEl("h3", { text: "Try an interactive chart" });
		example.createEl("p", { text: "Click a series in the legend to hide it. Create a sample note to edit the chart in Studio." });
		const sample = communityNotes[1];
		const exampleChart = { ...sample.views[0].spec, height: 224 };
		const demo = "```viz\n# <!-- prism: chart eager notoolbar height=232 -->\n" + JSON.stringify(exampleChart) + "\n```";
		await MarkdownRenderer.render(this.app, demo, example, "", this);
		const links = line(example);
		action(links, "Create sample note", "file-plus", () => reviewNote(this.plugin, sample));
		const changes = this.sections.new.createEl("details", { cls: "ph-details" });
		changes.createEl("summary", { text: "What’s new in Prism " + PRISM_VERSION });
		await MarkdownRenderer.render(this.app, WHATS_NEW, changes.createDiv(), "", this);
		await MarkdownRenderer.render(this.app, skillGuide(vaultPath), this.sections.skill, "", this);
		await MarkdownRenderer.render(this.app, CHANGELOG, this.sections.changelog, "", this);
	}

	/** Scrolls to the start of `section` once the page is rendered. */
	async show(section: GuideSection) {
		this.ready ??= this.draw();
		await this.ready;
		this.switchTo(section);
	}
	private switchTo(section: GuideSection) {
		for (const [key, btn] of this.tabs) {
			btn.setAttribute("aria-pressed", String(key === section));
			this.sections[key]?.toggle(key === section);
		}
		this.contentEl.scrollTop = 0;
	}
}
