import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./layout";

let backdrop: { ctx: CanvasRenderingContext2D; fill: CanvasGradient } | null = null;

/** Painted on BC's canvas under the shell, so later canvas draws show on top; gradient cached per canvas. */
export function paintBackdrop(): void {
    if (typeof MainCanvas === "undefined" || !MainCanvas) return;
    const ctx = MainCanvas;
    if (backdrop?.ctx !== ctx) {
        const fill = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
        fill.addColorStop(0, "#ddd0b4");
        fill.addColorStop(1, "#d1c2a2");
        backdrop = { ctx, fill };
    }
    ctx.save();
    ctx.fillStyle = backdrop.fill;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.restore();
}
