import { logger } from "@/sdk/log";
import type { Screen } from "./screen";

let current: Screen | null = null;

export function currentScreen(): Screen | null {
    return current;
}

export function switchTo(next: Screen | null): void {
    const previous = current;
    current = next;
    if (previous) {
        try {
            previous.unload();
        } catch (error) {
            logger.error("Failed to unload screen", previous, error);
        }
    }
    if (next) {
        try {
            next.load();
        } catch (error) {
            logger.error("Failed to load screen", next, error);
        }
    }
}

/** Opens a screen; leaving it with {@link Screen.exit} returns to the current one. */
export function openScreen(screen: Screen | null): void {
    if (screen) screen.returnTo = current;
    switchTo(screen);
}

/** Closes every screen without running exit handlers. */
export function closeScreens(): void {
    switchTo(null);
}
