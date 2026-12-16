/** No backdrop-filter over BC's canvas (repaints every frame); real blur only on modal and toasts. */

import { BASE_CSS } from "./base";
import { CONTROLS_CSS } from "./controls";
import { LAYOUT_CSS } from "./layout";
import { MEDIA_CSS } from "./media";
import { MODAL_CSS } from "./modal";
import { SECTIONS_CSS } from "./sections";
import { STUDIO_CSS } from "./studio";
import { SYNC_CSS } from "./sync";
import { TOASTS_CSS } from "./toasts";
import { WARDROBE_CSS } from "./wardrobe";

const STYLE_ID = "dw-sdk-styles";

/** Order matters: later rules override earlier ones, and the media queries come last. */
const CSS = [
    BASE_CSS, LAYOUT_CSS, SECTIONS_CSS, CONTROLS_CSS, SYNC_CSS,
    TOASTS_CSS, MODAL_CSS, WARDROBE_CSS, STUDIO_CSS, MEDIA_CSS,
].join("");

export function ensureStyles(fontFamily?: string): void {
    if (fontFamily) document.documentElement.style.setProperty("--dw-font", fontFamily);
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.append(style);
}
