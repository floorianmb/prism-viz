// Use Obsidian's factories in the host. A sandboxed block has its own document
// and no Obsidian globals. Bind its factories before any user script can run.
// The offline linter also imports this module, without a document.
const frame = typeof window === "undefined" ? undefined : window;
const nativeElement = frame?.document?.createElementNS.bind(frame.document) ?? (() => {
	throw new Error("Rendering requires a document");
});
const hostElement = frame?.createEl;
const hostSvg = frame?.createSvg;

/** New detached HTML element, optionally with a class name. */
function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string): HTMLElementTagNameMap[K] {
	if (hostElement) return hostElement(tag, { cls });
	const el = nativeElement("http://www.w3.org/1999/xhtml", tag) as HTMLElementTagNameMap[K];
	if (cls) el.className = cls;
	return el;
}

export const createEl = element;

/** New detached <div>. */
export const createDiv = (cls?: string): HTMLDivElement => element("div", cls);

/** New detached <span>. */
export const createSpan = (cls?: string): HTMLSpanElement => element("span", cls);

/** New detached SVG element. */
export function createSvg<K extends keyof SVGElementTagNameMap>(tag: K): SVGElementTagNameMap[K] {
	if (hostSvg) return hostSvg(tag);
	return nativeElement("http://www.w3.org/2000/svg", tag);
}

/** Whether a value is an HTML element (stands in for Obsidian's Node.instanceOf). */
export function isHtmlElement(value: unknown): value is HTMLElement {
	if (typeof value !== "object" || value === null) return false;
	const node = value as Partial<Element>;
	return node.nodeType === 1 && node.namespaceURI === "http://www.w3.org/1999/xhtml";
}

/** Whether a value is a <canvas> element. */
export function isCanvas(value: unknown): value is HTMLCanvasElement {
	return isHtmlElement(value) && value.tagName === "CANVAS";
}
