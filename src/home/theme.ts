import { BASE_CSS } from "../document";
import { themeToCss, type ThemeSnapshot } from "../protocol";
import { guardHtml } from "../loopGuard";
import { scriptJson } from "../util";

export type Control = { label: string; value: string | number | boolean };
export type Controls = Record<string, Control>;
export function cleanControls(value: unknown): Controls {
	if (typeof value !== "object" || !value || Array.isArray(value) || Object.keys(value).length > 12)
		throw new Error("Use up to 12 editable controls.");
	const out: Controls = {};
	for (const [id, entry] of Object.entries(value) as [string, unknown][]) {
		if (
			!/^[a-zA-Z][\w-]{0,39}$/.test(id) ||
			["constructor", "prototype"].includes(id) ||
			!entry ||
			typeof entry !== "object" ||
			!("label" in entry) ||
			typeof entry.label !== "string" ||
			!entry.label.trim() ||
			entry.label.length > 60 ||
			!("value" in entry) ||
			!(
				(typeof entry.value === "string" && entry.value.length <= 500) ||
				typeof entry.value === "boolean" ||
				(typeof entry.value === "number" && Number.isFinite(entry.value))
			)
		)
			throw new Error("Widget controls need a short name, a label and a text, number or toggle value.");
		out[id] = { label: entry.label, value: entry.value };
	}
	return out;
}

export const designBrief =
	"Use Prism's built-in styles first. Use .stack, .row, .grid, .kpi, .muted, .label, button.primary, progress and standard inputs. The card already supplies a title and padding. Use transparent backgrounds, --accent, --text-normal, --text-muted and --background-modifier-border. Avoid fixed colors, fonts and duplicate headings. Expose settings via optional controls on custom widgets, e.g. controls: {goal:{label:'Daily goal',value:8}}. Read window.prismWidget.goal in your script or use data-prism-text=\"goal\" on a text element. Use up to 12 text, number or boolean values.";

// A custom widget may only show its own document. Like block frames (frame.ts), every
// srcdoc announces itself once with a fresh nonce and reports when it unloads, so a
// page the widget navigated to cannot pass as the widget, even if it learned the nonce.
export const homeFrameKey = "prismHome";
export function frameWatch() {
	let expect = "",
		ready = false,
		leaving = false;
	return {
		start(nonce: string) {
			expect = nonce;
			ready = leaving = false;
		},
		message(data: unknown) {
			if (!data || typeof data !== "object" || !expect) return;
			const { [homeFrameKey]: nonce, state } = data as Record<string, unknown>;
			if (nonce !== expect) return;
			if (state === "leave") leaving = true;
			else if (state === "ready") ready = true;
		},
		/** After each load: true if the frame still shows the widget's own document. */
		loaded() {
			const own = ready && !leaving;
			if (own) expect = "";
			else leaving = true;
			ready = false;
			return own;
		},
	};
}

export function customDoc(html: string, dark: boolean, accent: string, theme?: ThemeSnapshot, controls?: Controls, nonce = ""): string {
	const color = /^#[a-f0-9]{6}$/i.test(accent) ? accent : "#7855cb";
	const vars = themeToCss({
		dark,
		palette: theme?.palette ?? [],
		vars: {
			"--text-normal": "CanvasText",
			"--text-muted": "GrayText",
			"--background-modifier-border": "#80808055",
			...theme?.vars,
			"--interactive-accent": color,
			"--text-on-accent": "#ffffff",
			"--accent": color,
		},
	});
	const values = Object.fromEntries(Object.entries(controls ?? {}).map(([k, c]) => [k, c.value]));
	return `<!doctype html><html class="theme-${dark ? "dark" : "light"}"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">
<style>${vars}${BASE_CSS}
:where(html){background-color:var(--background-primary,Canvas)}
:where(body){font-family:var(--font-interface,system-ui,sans-serif);font-size:var(--font-ui-small,14px);line-height:1.45}
:where(button.primary,button.mod-cta):hover{background:color-mix(in srgb,var(--accent),#000 9%)}
:where(input,textarea,select){max-width:100%}
:where(.kpi){font-size:clamp(28px,13vw,46px);letter-spacing:-.04em}
:where(.stack){gap:12px}
:where(body>.stack:nth-child(1 of :not(script,style)):nth-last-child(1 of :not(script,style))){min-height:100vh;justify-content:center}
:where(.kpi){font-weight:550}
:where(button){font-weight:500}
</style><script>
{const host=parent,id=${scriptJson(nonce)};host.postMessage({${homeFrameKey}:id,state:"ready"},"*");addEventListener("pagehide",()=>host.postMessage({${homeFrameKey}:id,state:"leave"},"*"))}
window.prismWidget=Object.freeze(${scriptJson(values)});
document.addEventListener("DOMContentLoaded",()=>{for(const el of document.querySelectorAll("[data-prism-text]")){
 const key=el.dataset.prismText;
 if(Object.prototype.hasOwnProperty.call(window.prismWidget,key))el.textContent=String(window.prismWidget[key]);
}});
{let count=0,start=0;window.__prismLoop=()=>{if(!count++){start=performance.now();setTimeout(()=>{count=0},0)}if(count%10000===0&&performance.now()-start>1400)throw Error("Widget loop stopped")}}
</script><body>${guardHtml(html)}</body></html>`;
}
