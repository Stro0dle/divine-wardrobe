import { BCOM_STORAGE_PREFIXES, MAIN_FOLDER, STORAGE_PREFIX } from "@/config";
import { isPacked, materialize, outfitJson, pack, toBase64, unpack, type LegacyStore, type PoolState, type StoredItem } from "./compactStore";

export interface Outfit {
    name: string
    folder?: string
    /** Base64 code or a session reference (see compactStore). */
    data: string
    /** Outfits from very old BCOM versions that only changed the hair. */
    isHairOnly?: boolean
    [key: string]: unknown
}

export interface WardrobeSettings {
    language?: string
    lastVersion?: string
    /** Folders shown first in the chest of drawers. */
    pinnedFolders?: string[]
    /** Name shown for the default drawer; its outfits keep `MAIN_FOLDER` as their folder. */
    mainFolderName?: string
    [key: string]: unknown
}

export interface WardrobeStore {
    outfits: Outfit[]
    folders: string[]
    settings: WardrobeSettings
    [key: string]: unknown
}

let member: number | null = null;
let current: WardrobeStore | null = null;
let pools: PoolState | null = null;
let lastRaw: string | null = null;
const itemsCache = new Map<string, StoredItem[]>();

export const storageKey = (memberNumber: number) => `${STORAGE_PREFIX}${memberNumber}`;

export function emptyStore(): WardrobeStore {
    return { outfits: [], folders: [MAIN_FOLDER], settings: {} };
}

const isUiFolder = (folder: string) => folder.startsWith("⬆️") || folder === "Return to Main Folder";

/** Fixes what older BCOM versions left behind: "Default" folder, UI-only entries, outfits without folder. */
export function normalize(store: Partial<LegacyStore>): WardrobeStore {
    const folders = (Array.isArray(store.folders) ? store.folders : [])
        .filter((folder): folder is string => typeof folder === "string" && !isUiFolder(folder))
        .map((folder) => (folder === "Default" ? MAIN_FOLDER : folder));
    const outfits = (Array.isArray(store.outfits) ? store.outfits : []).map((outfit) => {
        const folder = !outfit.folder || outfit.folder === "Default" ? MAIN_FOLDER : outfit.folder;
        return { ...outfit, folder } as Outfit;
    });
    const unique = [...new Set([MAIN_FOLDER, ...folders, ...outfits.map((outfit) => outfit.folder!)])];
    const settings = typeof store.settings === "object" && store.settings !== null ? store.settings : {};
    return { ...store, outfits, folders: unique, settings } as WardrobeStore;
}

/** BC Outfit Manager's store for this member, read only. */
export function readBcomStore(memberNumber: number): WardrobeStore | null {
    const compact = localStorage.getItem(`${BCOM_STORAGE_PREFIXES.compact}${memberNumber}`);
    if (isPacked(compact)) return normalize(JSON.parse(unpack(compact).json) as LegacyStore);
    const legacy = localStorage.getItem(`${BCOM_STORAGE_PREFIXES.legacy}${memberNumber}`);
    if (!legacy) return null;
    const parsed = JSON.parse(legacy) as Partial<LegacyStore> | null;
    return parsed && Array.isArray(parsed.outfits) ? normalize(parsed) : null;
}

/** Adds the outfits `extra` has that `target` lacks; a taken name with other content gets " (2)". Returns the count added. */
export function mergeInto(target: WardrobeStore, extra: WardrobeStore): number {
    const byName = new Map(target.outfits.map((outfit) => [outfit.name, outfit]));
    let added = 0;
    for (const outfit of extra.outfits) {
        const existing = byName.get(outfit.name);
        if (existing && outfitJson(existing.data) === outfitJson(outfit.data)) continue;
        let name = outfit.name;
        for (let n = 2; byName.has(name); n++) name = `${outfit.name} (${n})`;
        const copy = { ...outfit, name };
        target.outfits.push(copy);
        byName.set(name, copy);
        added++;
    }
    for (const folder of extra.folders) {
        if (!target.folders.includes(folder)) target.folders.push(folder);
    }
    return added;
}

function readOwn(memberNumber: number): WardrobeStore | null {
    const raw = localStorage.getItem(storageKey(memberNumber));
    if (raw === null) return null;
    // An unreadable value throws: treating it as empty would overwrite it on the next save.
    const { json, state } = unpack(raw);
    pools = state;
    lastRaw = raw;
    return normalize(JSON.parse(json) as LegacyStore);
}

function write(store: WardrobeStore): void {
    const { packed, json, state } = pack(JSON.stringify(store), pools);
    localStorage.setItem(storageKey(member!), packed);
    pools = state;
    lastRaw = packed;
    current = normalize(JSON.parse(json) as LegacyStore);
}

export interface LoadResult {
    store: WardrobeStore
    /** Outfits imported from BC Outfit Manager on this first load. */
    imported: number
}

/** Loads the member's wardrobe; the very first time, copies BC Outfit Manager's outfits without touching them. */
export function loadStore(memberNumber: number): LoadResult {
    member = memberNumber;
    itemsCache.clear();
    const own = readOwn(memberNumber);
    if (own) {
        current = own;
        return { store: own, imported: 0 };
    }
    pools = null;
    lastRaw = null;
    const bcom = readBcomStore(memberNumber);
    current = emptyStore();
    if (!bcom || bcom.outfits.length === 0) return { store: current, imported: 0 };
    current = { ...bcom, settings: {} };
    write(current);
    return { store: current, imported: current.outfits.length };
}

export function store(): WardrobeStore {
    if (!current) throw new Error("Wardrobe not loaded");
    if (member !== null && localStorage.getItem(storageKey(member)) !== lastRaw) current = readOwn(member) ?? current;
    return current;
}

/** Applies `change` and saves; on failure (storage full...) nothing changes and the error is rethrown. */
export function commit<T>(change: (store: WardrobeStore) => T): T {
    const snapshot = JSON.stringify(store());
    try {
        const result = change(current!);
        write(current!);
        return result;
    } catch (error) {
        current = JSON.parse(snapshot) as WardrobeStore;
        throw error;
    }
}

/** Null for an outfit that cannot be read: callers show it as unreadable instead of failing. Non-object entries are skipped. */
export function outfitItems(outfit: Outfit): StoredItem[] | null {
    const cached = itemsCache.get(outfit.data);
    if (cached) return cached;
    let parsed: unknown;
    try {
        const json = outfitJson(outfit.data);
        if (!json) return null;
        parsed = JSON.parse(json);
    } catch {
        return null;
    }
    if (!Array.isArray(parsed)) return null;
    const items = parsed.filter((item): item is StoredItem => typeof item === "object" && item !== null && !Array.isArray(item));
    itemsCache.set(outfit.data, items);
    return items;
}

/** The outfit as a shareable BCX code. */
export function outfitCode(outfit: Outfit): string {
    return toBase64(outfit.data);
}

/** The whole store in BCOM's historical format, for backup files. */
export function exportStore(): WardrobeStore {
    return JSON.parse(materialize(JSON.stringify(store()))) as WardrobeStore;
}

export function storedSize(): number {
    return lastRaw?.length ?? 0;
}
