import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/sdk/ui/layout";
import type { Outfit } from "@/storage/store";
import { drawPreview } from "../preview";

interface CanvasRect { x: number; y: number; width: number; height: number }

/** The mirror repaints at most this often (ms) while nothing changes: blinking and animated items stay smooth. */
const MIRROR_FRAME = 33;

function canvasRectOf(element: HTMLElement): CanvasRect | null {
    const canvas = typeof MainCanvas !== "undefined" ? MainCanvas?.canvas?.getBoundingClientRect() : undefined;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return null;
    const sx = CANVAS_WIDTH / canvas.width;
    const sy = CANVAS_HEIGHT / canvas.height;
    return { x: (box.left - canvas.left) * sx, y: (box.top - canvas.top) * sy, width: box.width * sx, height: box.height * sy };
}

/** Fits a character (500 × 1000 units at zoom 1) in `glass`, standing on its bottom edge. */
function fitIn(glass: CanvasRect): { x: number; y: number; zoom: number } {
    const zoom = Math.min(1, (glass.height - 24) / 1000, (glass.width - 10) / 500);
    return { x: glass.x + (glass.width - 500 * zoom) / 2, y: glass.y + glass.height - 1000 * zoom - 8, zoom };
}

/** BC draws the character on its own canvas (under the armoire) each frame; it is copied from there into the glass. */
export function buildMirror(section: HTMLElement, target: Character, look: () => Outfit | null, onRefresh: (refresh: () => void) => void): void {
    const frame = el("div", "dw-mirror__frame");
    const glass = el("div", "dw-mirror__glass");
    const canvas = el("canvas", "dw-mirror__canvas");
    canvas.setAttribute("role", "img");
    glass.append(canvas);
    frame.append(glass);
    const plate = el("div", "dw-mirror__plate");
    const title = el("p", "dw-mirror__title");
    const hint = el("p", "dw-mirror__hint");
    plate.append(title, hint);
    section.append(frame, plate);

    let texts = "";
    let painted = { at: 0, outfit: null as Outfit | null, rect: "" };
    onRefresh(() => {
        const outfit = look();
        const [label, note] = outfit
            ? [t("mirror.trying", { name: outfit.name }), t("mirror.trying_hint")]
            : [t("mirror.as_is", { name: CharacterNickname(target) }), t("mirror.as_is_hint")];
        if (`${label}\u0000${note}` !== texts) {
            texts = `${label}\u0000${note}`;
            title.textContent = label;
            title.title = label;
            hint.textContent = note;
            canvas.setAttribute("aria-label", label);
        }
        // A new outfit or a moved glass paints at once; otherwise at most every MIRROR_FRAME ms.
        const rect = canvasRectOf(glass);
        if (!rect) return;
        const where = `${Math.round(rect.x)},${Math.round(rect.y)},${Math.round(rect.width)},${Math.round(rect.height)}`;
        const now = performance.now();
        if (outfit === painted.outfit && where === painted.rect && now - painted.at < MIRROR_FRAME) return;
        painted = { at: now, outfit, rect: where };
        paintMirror(target, glass, canvas, rect, outfit);
    });
}

function paintMirror(target: Character, glass: HTMLElement, canvas: HTMLCanvasElement, rect: CanvasRect, outfit: Outfit | null): void {
    if (typeof MainCanvas === "undefined" || !MainCanvas?.canvas) return;
    const out = canvas.getContext("2d");
    if (!out) return;
    const source = MainCanvas.canvas;
    const sx = source.width / CANVAS_WIDTH;
    const sy = source.height / CANVAS_HEIGHT;
    // No more pixels than BC's canvas has there: a phone's 3x screen would only copy upscaled ones.
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(Math.min(glass.clientWidth * ratio, rect.width * sx)));
    const height = Math.max(1, Math.round(Math.min(glass.clientHeight * ratio, rect.height * sy)));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    MainCanvas.clearRect(rect.x, rect.y, rect.width, rect.height);
    const { x, y, zoom } = fitIn(rect);
    drawPreview(target, outfit, x, y, zoom);
    out.clearRect(0, 0, width, height);
    out.drawImage(source, rect.x * sx, rect.y * sy, rect.width * sx, rect.height * sy, 0, 0, width, height);
}
