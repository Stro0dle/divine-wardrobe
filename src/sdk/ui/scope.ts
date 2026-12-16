import { logger } from "@/sdk/log";
import type { Placement } from "./layout";

export interface Placed {
    element: HTMLElement
    placement: Placement
    positioned: boolean
}

/** Everything a screen (or one of its nav pages) created, released together. */
export class Scope {
    public readonly placed: Placed[] = [];
    public readonly elements: Element[] = [];
    public readonly disposers: (() => void)[] = [];
    public readonly refreshers: (() => void)[] = [];

    public dispose(): void {
        for (const dispose of this.disposers.splice(0).reverse()) {
            try {
                dispose();
            } catch (error) {
                logger.error("Screen cleanup failed:", error);
            }
        }
        for (const element of this.elements.splice(0)) element.remove();
        this.placed.length = 0;
        this.refreshers.length = 0;
    }
}
