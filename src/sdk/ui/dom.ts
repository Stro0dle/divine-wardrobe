import type { Tooltip } from "./options";

/** Creates an element; `text` is set as text, never parsed as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text?: string): HTMLElementTagNameMap[K] {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

/** A throw yields `fallback`: getters may run before data is ready. */
export function safely<T>(read: () => T, fallback: T): T {
    try {
        return read();
    } catch {
        return fallback;
    }
}

export const DISABLED_ATTR = "aria-disabled";

export function isDisabledElement(element: Element): boolean {
    return element.getAttribute(DISABLED_ATTR) === "true";
}

export function attachTooltip(host: HTMLElement, tooltip: Tooltip | undefined): void {
    if (!tooltip) return;
    host.append(el("span", `dw-tooltip dw-tooltip--${tooltip.side ?? "left"}`, tooltip.text));
    host.setAttribute("aria-label", tooltip.text);
}
