import { MAIN_FOLDER } from "@/config";

/** Kept while the page stays open, across openings of the wardrobe. */
export const session = {
    folder: MAIN_FOLDER,
    /** Outfit shown, options and Studio target. */
    focused: null as string | null,
    /** Per outfit: slots toggled away from their section default (see shouldApplyGroup). */
    toggles: new Map<string, Set<string>>(),
    studio: {
        editing: null as string | null,
        workInProgress: null as Item[] | null
    }
};

export function togglesOf(name: string): Set<string> {
    let toggles = session.toggles.get(name);
    if (!toggles) {
        toggles = new Set();
        session.toggles.set(name, toggles);
    }
    return toggles;
}

export const toggleCount = (name: string | null) => (name ? session.toggles.get(name)?.size ?? 0 : 0);

export function renameInSession(from: string, to: string): void {
    const toggles = session.toggles.get(from);
    session.toggles.delete(from);
    if (toggles?.size) session.toggles.set(to, toggles);
    if (session.focused === from) session.focused = to;
    if (session.studio.editing === from) session.studio.editing = to;
}

export function forgetInSession(name: string): void {
    session.toggles.delete(name);
    if (session.focused === name) session.focused = null;
    if (session.studio.editing !== name) return;
    session.studio.editing = null;
    session.studio.workInProgress = null;
}

export function resetSession(): void {
    session.folder = MAIN_FOLDER;
    session.focused = null;
    session.toggles.clear();
    session.studio.editing = null;
    session.studio.workInProgress = null;
}
