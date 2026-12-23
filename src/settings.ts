import { disclosure } from "./home/ui";
import { App, PluginSettingTab, Setting, type SettingDefinitionItem } from "obsidian";
import type PrismPlugin from "../main";
import { normalizeAllowlist } from "./document";
import { DEFAULT_ONLINE, OnlineSettings, onlineSettings } from "./online/settings";

import type { Board, Memory, Pack } from "./home/model";

export interface PrismSettings {
	home?: Board;
	homeMemory?: Record<string, Memory>;
	homePacks?: Pack[];
	openHome?: boolean;
	/** Height reserved for a block before it has measured itself. */
	defaultHeight: number;
	/** Upper bound for auto-height. */
	maxAutoHeight: number;
	/** Push theme changes into rendered blocks live. */
	themeSync: boolean;
	/** CSP host sources allowed for scripts, styles, images, fonts and fetch. */
	networkAllowlist: string[];
	/** Write a PNG of every successfully rendered block to .prism/snapshots. */
	snapshots: boolean;
	/** Render blocks only when they scroll into view. */
	lazyRender: boolean;
	/** Write errors to .prism/errors.json. */
	errorLog: boolean;
	/** Vault folders whose data files (csv, tsv, json, yaml, txt) blocks may read via prism.data(). */
	dataFolders: string[];
	/** Opt-in network features (prism.http, web pages); all off by default. */
	online: OnlineSettings;
	/** Open the agent skill guide and changelog once after installing or updating Prism. */
	showGuideAfterUpdate: boolean;
	/** prism.edit: blocks may change their own note after the reader allowed it once per block. */
	noteEdits: boolean;
	/** Underline lines with block errors in the editor. */
	editorErrors: boolean;
	/** Milliseconds the pointer rests on a note link inside a block before its page preview opens. */
	hoverDelay: number;
	/** Live Document exports end with a "Made with Prism for Obsidian" link (chosen in the export dialog). */
	liveCredit: boolean;
}

export const DEFAULT_SETTINGS: PrismSettings = {
	defaultHeight: 240,
	maxAutoHeight: 6000,
	themeSync: true,
	networkAllowlist: [],
	snapshots: false,
	lazyRender: true,
	errorLog: true,
	dataFolders: [],
	online: { ...DEFAULT_ONLINE },
	showGuideAfterUpdate: true,
	noteEdits: true,
	editorErrors: true,
	hoverDelay: 600,
	liveCredit: true,
};

type Row = {
	name: string;
	desc: string;
	aliases?: string[];
	render: (row: Setting) => void;
};

export class PrismSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: PrismPlugin
	) {
		super(app, plugin);
	}

	// Use the same controls and consent callbacks in the searchable tab and on older hosts.
	private sections() {
		const plugin = this.plugin;
		const s = plugin.settings;
		type ToggleKey = { [K in keyof PrismSettings]-?: NonNullable<PrismSettings[K]> extends boolean ? K : never }[keyof PrismSettings];
		const toggle = (key: ToggleKey, name: string, desc: string, after?: (enabled: boolean) => void, aliases?: string[]): Row => ({
			name,
			desc,
			aliases,
			render(row) {
				row.addToggle((t) =>
					t.setValue(!!s[key]).onChange(async (value) => {
						s[key] = value;
						await plugin.saveSettings();
						after?.(value);
					})
				);
			},
		});
		const height = (key: "defaultHeight" | "maxAutoHeight", name: string, desc: string, min: number, max: number): Row => ({
			name,
			desc,
			render(row) {
				row.addText((t) => {
					const input = t.inputEl;
					input.type = "number";
					input.min = String(min);
					input.max = String(max);
					input.setAttribute("aria-label", name);
					t.setValue(String(s[key])).onChange(async (value) => {
						const n = Number(value);
						if (!Number.isInteger(n) || n < min || n > max) return;
						s[key] = n;
						await plugin.saveSettings();
					});
					input.onblur = () => t.setValue(String(s[key]));
				});
			},
		});
		const general: Row[] = [
			toggle("openHome", "Open Home on startup", "Start in your dashboard when this vault opens.", undefined, ["dashboard", "widgets"]),
			{
				name: "Agent skill",
				desc: "Connect Codex or Claude Code to create and check visualizations.",
				render(row) {
					row.addButton((b) => b.setButtonText("Show install guide").onClick(() => void plugin.openGuide("skill")));
				},
			},
			toggle("showGuideAfterUpdate", "Show guide after updates", "Show the quick start, new features and changelog once per version."),
			toggle("themeSync", "Theme sync", "Update blocks when you switch themes or change between light and dark mode.", (on) => {
				if (on) plugin.refreshTheme();
			}),
		];
		const advanced: Row[] = [
			height("defaultHeight", "Default height", "Space reserved before a block sizes itself, from 40 to 4,000 pixels.", 40, 4000),
			height("maxAutoHeight", "Maximum auto height", "Limit automatically sized blocks to between 200 and 20,000 pixels.", 200, 20000),
			{
				name: "Link preview delay",
				desc: "How long to hover over a note link before its preview opens.",
				render(row) {
					const show = (ms: number) =>
						row.setDesc(
							ms === 0
								? "Show note previews immediately on hover."
								: "Show note previews after " + (ms / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + " s of hovering."
						);
					show(s.hoverDelay);
					row.addSlider((sl) =>
						sl
							.setLimits(0, 2000, 100)
							.setValue(s.hoverDelay)
							.onChange(async (v) => {
								s.hoverDelay = v;
								show(v);
								await plugin.saveSettings();
							})
					);
				},
			},
			toggle(
				"lazyRender",
				"Lazy rendering",
				"Render blocks only when they scroll near the viewport. Keeps notes with many blocks fast."
			),
			toggle(
				"errorLog",
				"Error log",
				"Write block errors, note paths and line numbers to .prism/errors.json for local agents.",
				(on) => {
					plugin.errorLog.enabled = on;
				}
			),
			toggle("editorErrors", "Errors in the editor", "Underline problems in a block and show messages at the end of the line.", () =>
				plugin.editorErrors.refreshAll()
			),
			toggle(
				"snapshots",
				"Snapshots",
				"Save rendered blocks as PNG files in .prism/snapshots with an index for local agents.",
				undefined,
				["PNG", "screenshots"]
			),
		];
		const access: Row[] = [
			toggle(
				"noteEdits",
				"Blocks may edit their note",
				"Allow task, table and property edits in the current note. Each block asks before its first edit and again when its code changes."
			),
			{
				name: "Data folders",
				desc: "Folders that blocks can read with prism.data(), one per line. Supports CSV, TSV, JSON, GeoJSON, YAML and TXT. Notes and hidden files stay private. Leave empty to turn off.",
				render: (dataSetting) => {
					const dataDesc = dataSetting.descEl;
					const dataStatus = dataDesc.createDiv({ cls: "prism-setting-status" });
					const showDataStatus = (folders: string[]) => {
						const vault = this.app.vault;
						const missing =
							typeof vault.getFolderByPath === "function" ? folders.filter((f) => f !== "/" && !vault.getFolderByPath(f)) : [];
						dataStatus.setText(missing.length ? `Not found: ${missing.join(", ")}` : "");
					};
					showDataStatus(s.dataFolders);
					dataSetting.addTextArea((t) => {
						t.inputEl.setAttribute("aria-label", "Data folders");
						t.inputEl.rows = 3;
						t.inputEl.addClass("prism-allowlist");
						t.setPlaceholder("Projects/data").setValue(s.dataFolders.join("\n"));
						t.onChange(async (v) => {
							s.dataFolders = Array.from(
								new Set(
									v
										.split("\n")
										.map((l) => l.trim().replace(/^\/+|\/+$/g, "") || (l.trim() === "/" ? "/" : ""))
										.filter(Boolean)
								)
							);
							showDataStatus(s.dataFolders);
							await this.plugin.saveSettings();
						});
					});
				},
			},
			{
				name: "Network allowlist",
				desc: "Allow these hosts for block scripts, styles, images, fonts and fetch. Enter one per line, such as cdn.jsdelivr.net or *.example.com. HTTPS is assumed. Leave empty to block these requests.",
				aliases: ["CSP", "domains"],
				render: (allowSetting) => {
					const desc = allowSetting.descEl;
					const status = desc.createDiv({ cls: "prism-setting-status" });
					const showStatus = (invalid: string[]) => {
						status.setText(invalid.length ? `Ignored (invalid): ${invalid.join(", ")}` : "");
					};
					allowSetting.addTextArea((t) => {
						t.inputEl.setAttribute("aria-label", "Network allowlist");
						t.inputEl.rows = 4;
						t.inputEl.addClass("prism-allowlist");
						t.setPlaceholder("cdn.jsdelivr.net").setValue(s.networkAllowlist.join("\n"));
						t.onChange(async (v) => {
							const { valid, invalid } = normalizeAllowlist(v.split(/[\n,]/));
							showStatus(invalid);
							s.networkAllowlist = valid;
							await this.plugin.saveSettings();
						});
					});
					allowSetting.addExtraButton((b) =>
						b
							.setIcon("refresh-cw")
							.setTooltip("Reload all blocks to apply")
							.onClick(() => this.plugin.reloadAll())
					);
				},
			},
		];
		return { general, advanced, access, online: onlineSettings(plugin) };
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const { general, advanced, access, online } = this.sections();
		return [
			{
				type: "group",
				cls: "ph-settings",
				items: [
					...general,
					{
						type: "page",
						name: "Rendering and diagnostics",
						desc: "Block sizing, link previews, errors and snapshots.",
						items: [{ type: "group", cls: "ph-settings", items: advanced }],
					},
				],
			},
			{ type: "group", heading: "Vault access", cls: "ph-settings", items: access },
			{ type: "group", heading: "Online access", cls: "ph-settings", items: online },
		];
	}

	// Obsidian 1.10–1.12 calls display() instead of consuming definitions.
	display(): void {
		const { containerEl } = this;
		const { general, advanced, access, online } = this.sections();
		containerEl.empty();
		containerEl.addClass("ph-settings");
		const render = (parent: HTMLElement, rows: Row[]) => {
			for (const row of rows) row.render(new Setting(parent).setName(row.name).setDesc(row.desc));
		};
		render(containerEl, general);
		render(disclosure(containerEl, "Rendering and diagnostics"), advanced);
		new Setting(containerEl).setName("Vault access").setHeading();
		render(containerEl, access);
		new Setting(containerEl).setName("Online access").setHeading();
		render(containerEl, online);
	}
}
