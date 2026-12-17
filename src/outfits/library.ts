import { LIMITS, MAIN_FOLDER, RESERVED_NAMES } from "@/config";
import { commit, emptyStore, mergeInto, normalize, readBcomStore, store, type Outfit, type WardrobeStore } from "@/storage/store";
import { forgetFolderInSession, forgetInSession, renameFolderInSession, renameInSession, resetSession, session } from "./session";
import { encodeItems } from "./codes";
import type { OutfitItem } from "./types";

export type NameKind = "outfit" | "folder";
export type NameCheck = { name: string } | { error: "empty" | "too_long" | "reserved"; max?: number };

const FORBIDDEN = /[<>:"/\\|?*\x00-\x1f]/g;

/** `allowReserved`: for a name that is only shown (the default drawer's), never used as a key. */
export function checkName(raw: string, kind: NameKind, allowReserved = false): NameCheck {
    const name = raw.replace(FORBIDDEN, "").trim();
    const max = kind === "folder" ? LIMITS.folderName : LIMITS.outfitName;
    if (!name) return { error: "empty" };
    if (name.length > max) return { error: "too_long", max };
    if (!allowReserved && RESERVED_NAMES.includes(name.toLowerCase())) return { error: "reserved" };
    return { name };
}

const folderOf = (outfit: Outfit) => outfit.folder ?? MAIN_FOLDER;

export const findOutfit = (name: string) => store().outfits.find((outfit) => outfit.name === name) ?? null;
export const outfitsIn = (folder: string) => store().outfits.filter((outfit) => folderOf(outfit) === folder);
export const folders = () => store().folders;
export const subfolders = () => store().folders.filter((folder) => folder !== MAIN_FOLDER).sort((a, b) => a.localeCompare(b));
export const freeSlots = () => LIMITS.outfits - store().outfits.length;

export function nameConflict(name: string, folder: string): { here: boolean; elsewhere: string[] } {
    const same = store().outfits.filter((outfit) => outfit.name === name);
    return {
        here: same.some((outfit) => folderOf(outfit) === folder),
        elsewhere: same.filter((outfit) => folderOf(outfit) !== folder).map(folderOf)
    };
}

export function saveOutfit(name: string, folder: string, items: OutfitItem[]): "added" | "replaced" {
    return commit((wardrobe) => {
        const outfit: Outfit = { name, folder, data: encodeItems(items) };
        const index = wardrobe.outfits.findIndex((existing) => existing.name === name && folderOf(existing) === folder);
        if (index < 0) {
            wardrobe.outfits.push(outfit);
            return "added";
        }
        wardrobe.outfits[index] = outfit;
        return "replaced";
    });
}

/** Another outfit already named `to` is replaced: the caller confirms first. */
export function renameOutfit(from: string, to: string): void {
    commit((wardrobe) => {
        wardrobe.outfits = wardrobe.outfits.filter((outfit) => outfit.name !== to);
        const outfit = wardrobe.outfits.find((existing) => existing.name === from);
        if (outfit) outfit.name = to;
    });
    forgetInSession(to);
    renameInSession(from, to);
}

export function deleteOutfits(names: readonly string[]): void {
    const doomed = new Set(names);
    commit((wardrobe) => {
        wardrobe.outfits = wardrobe.outfits.filter((outfit) => !doomed.has(outfit.name));
    });
    names.forEach(forgetInSession);
}

export interface MoveResult {
    moved: number
    already: number
    conflicts: number
}

/** Outfits whose name is taken in `folder` stay where they are. */
export function moveOutfits(names: readonly string[], folder: string): MoveResult {
    const result: MoveResult = { moved: 0, already: 0, conflicts: 0 };
    const taken = new Set(outfitsIn(folder).map((outfit) => outfit.name));
    commit((wardrobe) => {
        for (const outfit of wardrobe.outfits.filter((existing) => names.includes(existing.name))) {
            if (folderOf(outfit) === folder) result.already++;
            else if (taken.has(outfit.name)) result.conflicts++;
            else {
                outfit.folder = folder;
                result.moved++;
            }
        }
    });
    return result;
}

export function moveWithinFolder(name: string, direction: -1 | 1): void {
    commit((wardrobe) => {
        const index = wardrobe.outfits.findIndex((outfit) => outfit.name === name);
        if (index < 0) return;
        const folder = folderOf(wardrobe.outfits[index]);
        let other = index + direction;
        while (other >= 0 && other < wardrobe.outfits.length && folderOf(wardrobe.outfits[other]) !== folder) other += direction;
        if (other < 0 || other >= wardrobe.outfits.length) return;
        [wardrobe.outfits[index], wardrobe.outfits[other]] = [wardrobe.outfits[other], wardrobe.outfits[index]];
    });
}

export const folderExists = (name: string) => store().folders.includes(name);

/** Pins of folders that still exist (a restore can drop folders). */
export function pinnedFolders(): string[] {
    const pins = store().settings.pinnedFolders;
    return Array.isArray(pins) ? pins.filter((folder) => folder !== MAIN_FOLDER && folderExists(folder)) : [];
}

export function setPinned(folder: string, pinned: boolean): void {
    commit((wardrobe) => {
        const pins = (wardrobe.settings.pinnedFolders ?? []).filter((existing) => existing !== folder);
        wardrobe.settings.pinnedFolders = pinned ? [...pins, folder] : pins;
    });
}

export function createFolder(name: string): void {
    commit((wardrobe) => {
        wardrobe.folders.push(name);
    });
}

/** The name the player gave the default drawer, or null for the translated default. */
export function mainFolderName(): string | null {
    const name = store().settings.mainFolderName;
    return typeof name === "string" && name.trim() ? name : null;
}

/** Display only: its outfits stay in `MAIN_FOLDER`, which BCOM and backups rely on. */
export function setMainFolderName(name: string | null): void {
    commit((wardrobe) => {
        if (name) wardrobe.settings.mainFolderName = name;
        else delete wardrobe.settings.mainFolderName;
    });
}

export function renameFolder(from: string, to: string): void {
    commit((wardrobe) => {
        wardrobe.folders = wardrobe.folders.map((folder) => (folder === from ? to : folder));
        for (const outfit of wardrobe.outfits.filter((existing) => existing.folder === from)) outfit.folder = to;
        if (wardrobe.settings.pinnedFolders) wardrobe.settings.pinnedFolders = wardrobe.settings.pinnedFolders.map((folder) => (folder === from ? to : folder));
    });
    renameFolderInSession(from, to);
}

export function deleteFolder(name: string): boolean {
    if (name === MAIN_FOLDER || outfitsIn(name).length > 0) return false;
    commit((wardrobe) => {
        wardrobe.folders = wardrobe.folders.filter((folder) => folder !== name);
        if (wardrobe.settings.pinnedFolders) wardrobe.settings.pinnedFolders = wardrobe.settings.pinnedFolders.filter((folder) => folder !== name);
    });
    forgetFolderInSession(name);
    return true;
}

/** An outfit entry the wardrobe can hold: a named entry whose data is a code (it may still turn out unreadable). */
const isOutfitEntry = (outfit: unknown): outfit is Outfit =>
    typeof outfit === "object" && outfit !== null && !Array.isArray(outfit)
    && typeof (outfit as Outfit).name === "string" && (outfit as Outfit).name.trim() !== "" && typeof (outfit as Outfit).data === "string"
    && ((outfit as Outfit).folder == null || typeof (outfit as Outfit).folder === "string");

/** Reads a backup file (Divine Wardrobe or BC Outfit Manager); null when it is not one. Malformed entries are left out. */
export function readBackup(text: string): WardrobeStore | null {
    try {
        const parsed = JSON.parse(text) as { data?: unknown } | null;
        const data = (parsed?.data ?? parsed) as Partial<WardrobeStore> | null;
        if (!data || typeof data !== "object" || !Array.isArray(data.outfits)) return null;
        return normalize({ ...data, outfits: data.outfits.filter(isOutfitEntry) });
    } catch {
        return null;
    }
}

export const conflictKey = (outfit: Outfit) => `${outfit.name}\u0000${folderOf(outfit)}`;

export function restoreConflicts(incoming: WardrobeStore): number {
    const existing = new Set(store().outfits.map(conflictKey));
    return incoming.outfits.filter((outfit) => existing.has(conflictKey(outfit))).length;
}

export type RestoreMode = "replace" | "merge_keep" | "merge_replace";

/** Returns how many outfits came from the file; the wardrobe never grows past the limit. */
export function restoreBackup(incoming: WardrobeStore, mode: RestoreMode): number {
    const imported = commit((wardrobe) => {
        const incomingKeys = new Set(incoming.outfits.map(conflictKey));
        const existingKeys = new Set(wardrobe.outfits.map(conflictKey));
        const kept = mode === "replace" ? [] : wardrobe.outfits.filter((outfit) => mode === "merge_keep" || !incomingKeys.has(conflictKey(outfit)));
        const added = mode === "merge_keep" ? incoming.outfits.filter((outfit) => !existingKeys.has(conflictKey(outfit))) : incoming.outfits;
        const outfits = [...kept, ...added].slice(0, LIMITS.outfits);
        wardrobe.outfits = outfits;
        wardrobe.folders = [...new Set([MAIN_FOLDER, ...(mode === "replace" ? [] : wardrobe.folders), ...incoming.folders])];
        const mainName = incoming.settings.mainFolderName;
        if (typeof mainName === "string" && mainName.trim() && (mode === "replace" || !wardrobe.settings.mainFolderName)) wardrobe.settings.mainFolderName = mainName;
        return Math.max(0, outfits.length - kept.length);
    });
    if (!folderExists(session.folder)) session.folder = MAIN_FOLDER;
    return imported;
}

/** Merges BC Outfit Manager's outfits again (renaming taken names); returns the count added. */
export function importFromBcom(): number | null {
    const bcom = readBcomStore(Player.MemberNumber);
    if (!bcom) return null;
    return commit((wardrobe) => {
        const before = wardrobe.outfits.length;
        mergeInto(wardrobe, bcom);
        wardrobe.outfits = wardrobe.outfits.slice(0, LIMITS.outfits);
        return wardrobe.outfits.length - before;
    });
}

/** Settings survive: language and version tracking are not outfits. */
export function deleteEverything(): void {
    commit((wardrobe) => {
        const settings = wardrobe.settings;
        Object.assign(wardrobe, emptyStore(), { settings });
    });
    resetSession();
}
