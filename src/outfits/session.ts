import { MAIN_FOLDER } from "@/config";
import { padlockSession } from "./padlocks";

/** Kept while the page stays open, across openings of the wardrobe. */
export const session = {
    folder: MAIN_FOLDER,
    /** Folders opened in the wardrobe, latest first. */
    recentFolders: [] as string[],
    /** Outfit shown, options and Studio target. */
    focused: null as string | null,
    /** Per outfit: slots toggled away from their section default (see shouldApplyGroup). */
    toggles: new Map<string, Set<string>>(),
    /** Per outfit: lock types left off when its padlocks are kept. */
    lockSkips: new Map<string, Set<string>>(),
    studio: {
        editing: null as string | null,
        workInProgress: null as Item[] | null
    }
};

/** Shows `folder` in the wardrobe and puts it first among the recent ones. */
export function openFolder(folder: string): void {
    session.folder = folder;
    session.recentFolders = [folder, ...session.recentFolders.filter((existing) => existing !== folder)].slice(0, 20);
}

export function renameFolderInSession(from: string, to: string): void {
    if (session.folder === from) session.folder = to;
    session.recentFolders = session.recentFolders.map((folder) => (folder === from ? to : folder));
}

export function forgetFolderInSession(folder: string): void {
    if (session.folder === folder) session.folder = MAIN_FOLDER;
    session.recentFolders = session.recentFolders.filter((existing) => existing !== folder);
}

export function togglesOf(name: string): Set<string> {
    let toggles = session.toggles.get(name);
    if (!toggles) {
        toggles = new Set();
        session.toggles.set(name, toggles);
    }
    return toggles;
}

export function lockSkipsOf(name: string): Set<string> {
    let skips = session.lockSkips.get(name);
    if (!skips) {
        skips = new Set();
        session.lockSkips.set(name, skips);
    }
    return skips;
}

/** Choices that change what wearing this outfit does: slots toggled, plus lock types left off while padlocks are kept. */
export function toggleCount(name: string | null): number {
    if (!name) return 0;
    const skips = padlockSession.choice === "keep" ? session.lockSkips.get(name)?.size ?? 0 : 0;
    return (session.toggles.get(name)?.size ?? 0) + skips;
}

/** Drops the outfit's choices once used. */
export function clearChoices(name: string): void {
    session.toggles.delete(name);
    session.lockSkips.delete(name);
}

export function renameInSession(from: string, to: string): void {
    const toggles = session.toggles.get(from);
    session.toggles.delete(from);
    if (toggles?.size) session.toggles.set(to, toggles);
    const skips = session.lockSkips.get(from);
    session.lockSkips.delete(from);
    if (skips?.size) session.lockSkips.set(to, skips);
    if (session.focused === from) session.focused = to;
    if (session.studio.editing === from) session.studio.editing = to;
}

export function forgetInSession(name: string): void {
    clearChoices(name);
    if (session.focused === name) session.focused = null;
    if (session.studio.editing !== name) return;
    session.studio.editing = null;
    session.studio.workInProgress = null;
}

export function resetSession(): void {
    session.folder = MAIN_FOLDER;
    session.recentFolders = [];
    session.focused = null;
    session.toggles.clear();
    session.lockSkips.clear();
    session.studio.editing = null;
    session.studio.workInProgress = null;
}
