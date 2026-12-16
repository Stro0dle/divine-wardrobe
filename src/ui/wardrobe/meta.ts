import type { Outfit } from "@/storage/store";
import { outfitMeta } from "../actions";

/** Hangers whose piece count is worked out per tick: a large folder must not freeze the opening. */
const META_BATCH = 40;

/** Piece counts need each outfit decoded: done a batch per tick, after the hangers show. */
export class MetaFiller {
    private queue: [HTMLElement, Outfit][] = [];
    private timer: number | undefined;

    public reset(): void {
        window.clearTimeout(this.timer);
        this.queue = [];
    }

    public push(element: HTMLElement, outfit: Outfit): void {
        this.queue.push([element, outfit]);
    }

    public fill(): void {
        const batch = this.queue.splice(0, META_BATCH);
        for (const [element, outfit] of batch) element.textContent = outfitMeta(outfit);
        if (this.queue.length) this.timer = window.setTimeout(() => this.fill(), 0);
    }
}
