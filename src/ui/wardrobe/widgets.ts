import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import type { Outfit } from "@/storage/store";
import { armoireIcon, type ArmoireIcon } from "../armoireIcons";

export function button(className: string, text: string, glyph?: ArmoireIcon, onClick?: () => void): HTMLButtonElement {
    const element = el("button", className);
    element.type = "button";
    if (glyph) element.append(armoireIcon(glyph));
    if (text) element.append(el("span", "", text));
    if (onClick) element.addEventListener("click", onClick);
    return element;
}

/** Icon only: the label is its name and tooltip. */
export function iconButton(className: string, glyph: ArmoireIcon, label: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
    const element = button(className, "", glyph);
    element.title = label;
    element.setAttribute("aria-label", label);
    element.addEventListener("click", (event) => {
        event.stopPropagation();
        onClick(event);
    });
    return element;
}

/** An icon that is read out, unlike the decorative ones. */
export function mark(glyph: ArmoireIcon, label: string, filled = false): SVGElement {
    const svg = armoireIcon(glyph, filled);
    svg.removeAttribute("aria-hidden");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    return svg;
}

export const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const matches = (outfit: Outfit, query: string) => !query || fold(outfit.name).includes(query);
export const countText = (count: number) => (count === 0 ? t("folders.count_empty") : t(count === 1 ? "folders.count_one" : "folders.count", { count }));

/** No hover on touch screens: the hints say "tap". */
export const touchOnly = () => typeof matchMedia === "function" && matchMedia("(hover: none)").matches;
