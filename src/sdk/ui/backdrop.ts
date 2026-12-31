import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./layout";

const BACKDROP = "#303446";

/** Painted on BC's canvas under the shell, so later canvas draws show on top. */
export function paintBackdrop(): void {
    if (typeof MainCanvas === "undefined" || !MainCanvas) return;
    MainCanvas.save();
    MainCanvas.fillStyle = BACKDROP;
    MainCanvas.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    MainCanvas.restore();
}
