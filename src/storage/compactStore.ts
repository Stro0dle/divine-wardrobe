/**
 * Compact outfit store. Each distinct item and craft is stored once; an outfit becomes a list of item indices.
 * Lists are cut into segments compressed with LZString.compressToUTF16. Reading back gives the exact original JSON.
 * Pure module: no DOM, no localStorage.
 */

export type StoredItem = { [key: string]: unknown };

export interface LegacyOutfit {
    name: string
    folder?: string
    data: string
    [key: string]: unknown
}

export interface LegacyStore {
    outfits: LegacyOutfit[]
    folders?: string[]
    settings?: { [key: string]: unknown }
    [key: string]: unknown
}

interface CompactOutfit {
    [key: string]: unknown
    data: number[] | string
}

interface PackedStore {
    v: 2
    /** The store without its outfits; `outfits: 0` keeps the key order. */
    top: { [key: string]: unknown }
    o: string[]
    i: string[]
    c: string[]
}

/** Pools of the last read or write, kept so indices stay stable between saves. */
export interface PoolState {
    items: (string | null)[]
    crafts: (string | null)[]
    /** Changes whenever indices stop being valid (fresh read or rebuild). */
    lineage: number
}

export interface PackStats {
    outfits: number
    pooled: number
    raw: number
    uniqueItems: number
    uniqueCrafts: number
    holes: number
}

const FORMAT_VERSION = 2;
const MAGIC = "DW2:";
const MAGICS = [MAGIC, "BCOM2:"];
const OUTFITS_PER_SEGMENT = 50;
const ITEMS_PER_SEGMENT = 512;
const CRAFTS_PER_SEGMENT = 256;
const MAX_HOLE_RATIO = 0.25;
const MEMO_LIMIT = 20000;

const jsonByData = new Map<string, string>();
const dataByJson = new Map<string, string>();
const segmentByJson = new Map<string, string>();
const jsonBySegment = new Map<string, string>();
const craftByItemJson = new Map<string, number>();

/** Session-unique prefix: a reference never looks like base64 (":" is not in its alphabet). */
const REF_MARK = "dw:";
const REF_PREFIX = `${REF_MARK}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}:`;
const jsonByRef = new Map<string, string>();
const refByJson = new Map<string, string>();
const indicesByRef = new Map<string, { lineage: number; indices: number[] }>();
let lineageCounter = 0;

function trimMemos(): void {
    if (craftByItemJson.size > 4 * MEMO_LIMIT) craftByItemJson.clear();
    if (jsonByData.size + dataByJson.size + segmentByJson.size + jsonBySegment.size < MEMO_LIMIT) return;
    jsonByData.clear();
    dataByJson.clear();
    segmentByJson.clear();
    jsonBySegment.clear();
}

function rememberOutfit(json: string, data: string): void {
    trimMemos();
    jsonByData.set(data, json);
    dataByJson.set(json, data);
}

function compressOutfitJson(json: string): string {
    const known = dataByJson.get(json);
    if (known !== undefined) return known;
    const data = LZString.compressToBase64(json);
    rememberOutfit(json, data);
    return data;
}

function compressSegment(json: string): string {
    const known = segmentByJson.get(json);
    if (known !== undefined) return known;
    const segment = LZString.compressToUTF16(json);
    trimMemos();
    segmentByJson.set(json, segment);
    jsonBySegment.set(segment, json);
    return segment;
}

function decompressSegment(segment: string, bypassMemo = false): string {
    const known = bypassMemo ? undefined : jsonBySegment.get(segment);
    if (known !== undefined) return known;
    const json = LZString.decompressFromUTF16(segment);
    if (!json) throw new Error("Unreadable storage segment");
    trimMemos();
    jsonBySegment.set(segment, json);
    segmentByJson.set(json, segment);
    return json;
}

function refFor(json: string): string {
    let ref = refByJson.get(json);
    if (ref === undefined) {
        ref = REF_PREFIX + refByJson.size.toString(36);
        refByJson.set(json, ref);
        jsonByRef.set(ref, json);
    }
    return ref;
}

function isPlainObject(value: unknown): value is { [key: string]: unknown } {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isRef(data: unknown): data is string {
    return typeof data === "string" && data.startsWith(REF_MARK);
}

export function isPacked(value: unknown): value is string {
    return typeof value === "string" && MAGICS.some((magic) => value.startsWith(magic));
}

/** Items JSON of an outfit, whether `data` is a reference or base64. */
export function outfitJson(data: unknown): string | null {
    if (typeof data !== "string" || data.length === 0) return null;
    if (!isRef(data)) return jsonByData.get(data) ?? LZString.decompressFromBase64(data);
    const json = jsonByRef.get(data);
    if (json === undefined) throw new Error("Unknown outfit reference");
    return json;
}

/** Base64 `data`, as shared codes and backup files expect. */
export function toBase64(data: string): string {
    if (!isRef(data)) return data;
    return compressOutfitJson(outfitJson(data)!);
}

/** Store JSON with every reference replaced by its base64. */
export function materialize(storeJson: string): string {
    const store = JSON.parse(storeJson);
    if (!isPlainObject(store) || !Array.isArray(store.outfits)) return storeJson;
    const outfits = store.outfits.map((outfit: unknown) =>
        isPlainObject(outfit) && isRef(outfit.data) ? { ...outfit, data: toBase64(outfit.data) } : outfit);
    return JSON.stringify({ ...store, outfits });
}

function parseItems(json: string): StoredItem[] | null {
    let items: unknown;
    try {
        items = JSON.parse(json);
    } catch {
        return null;
    }
    if (!Array.isArray(items)) return null;
    // 0 marks a hole in segments, and a numeric Craft would read as a craft index.
    const valid = items.every((item) => isPlainObject(item) && typeof item.Craft !== "number");
    return valid ? (items as StoredItem[]) : null;
}

/** Decodes `data` and checks it can be rebuilt byte for byte; null keeps the outfit as is. */
function decodeOutfitData(data: unknown): { items: StoredItem[]; json: string } | null {
    if (typeof data !== "string" || data.length === 0) return null;
    if (isRef(data)) {
        const json = jsonByRef.get(data);
        if (json === undefined) throw new Error("Unknown outfit reference, write cancelled");
        return { items: JSON.parse(json) as StoredItem[], json };
    }
    const known = jsonByData.get(data);
    let json = known ?? null;
    if (json === null) {
        try {
            json = LZString.decompressFromBase64(data);
        } catch {
            return null;
        }
    }
    if (!json) return null;
    const items = parseItems(json);
    if (!items) return null;
    if (known !== undefined) return { items, json };
    if (JSON.stringify(items) !== json || LZString.compressToBase64(json) !== data) return null;
    rememberOutfit(json, data);
    return { items, json };
}

function holeCount(state: PoolState): number {
    return state.items.filter((entry) => entry === null).length + state.crafts.filter((entry) => entry === null).length;
}

function rebuildOutfitJson(indices: number[], items: (string | null)[], crafts: (string | null)[]): string {
    return JSON.stringify(indices.map((index) => {
        const itemJson = items[index];
        if (itemJson == null) throw new Error(`Item ${index} missing from pool`);
        const item = JSON.parse(itemJson) as StoredItem;
        if (typeof item.Craft !== "number") return item;
        const craftJson = crafts[item.Craft];
        if (craftJson == null) throw new Error(`Craft ${item.Craft} missing from pool`);
        return { ...item, Craft: JSON.parse(craftJson) };
    }));
}

function packPool(pool: (string | null)[], perSegment: number): string[] {
    const segments: string[] = [];
    for (let start = 0; start < pool.length; start += perSegment) {
        const slice = pool.slice(start, start + perSegment).map((entry) => entry ?? "0");
        segments.push(compressSegment(`[${slice.join(",")}]`));
    }
    return segments;
}

function unpackPool(segments: string[], bypassMemo: boolean): { parsed: unknown[]; json: (string | null)[] } {
    const parsed: unknown[] = [];
    const json: (string | null)[] = [];
    for (const segment of segments) {
        for (const entry of JSON.parse(decompressSegment(segment, bypassMemo)) as unknown[]) {
            parsed.push(entry);
            json.push(entry === 0 ? null : JSON.stringify(entry));
        }
    }
    return { parsed, json };
}

function trimTrailingHoles(pool: (string | null)[]): void {
    while (pool.length && pool[pool.length - 1] === null) pool.pop();
}

function indexPool(pool: (string | null)[]): Map<string, number> {
    const index = new Map<string, number>();
    pool.forEach((entry, position) => {
        if (entry !== null) index.set(entry, position);
    });
    return index;
}

/**
 * Store JSON to the value to write. `previous` keeps indices stable.
 * Throws without producing anything when the read-back would differ.
 */
export function pack(legacyJson: string, previous?: PoolState | null): { packed: string; json: string; state: PoolState; stats: PackStats } {
    const legacy = JSON.parse(legacyJson) as LegacyStore;
    if (!isPlainObject(legacy) || !Array.isArray(legacy.outfits)) throw new Error("Invalid outfit store, write cancelled");

    const tooManyHoles = !!previous && holeCount(previous) > MAX_HOLE_RATIO * (previous.items.length + previous.crafts.length);
    const base = previous && !tooManyHoles ? previous : null;
    const crafts = base ? base.crafts.slice() : [];
    const items = base ? base.items.slice() : [];
    const craftIndex = indexPool(crafts);
    const itemIndex = indexPool(items);
    const usedCrafts = new Set<number>();
    const usedItems = new Set<number>();
    const lineage = base ? base.lineage : ++lineageCounter;

    const cachedIndices = (data: unknown): number[] | null => {
        if (!base || !isRef(data)) return null;
        const cached = indicesByRef.get(data);
        if (!cached || cached.lineage !== lineage) return null;
        return cached.indices.every((index) => items[index] != null) ? cached.indices : null;
    };
    const craftOf = (itemJson: string): number => {
        const known = craftByItemJson.get(itemJson);
        if (known !== undefined) return known;
        const value = (JSON.parse(itemJson) as StoredItem).Craft;
        const craft = typeof value === "number" ? value : -1;
        craftByItemJson.set(itemJson, craft);
        return craft;
    };
    const markUsed = (indices: number[]): void => {
        for (const index of indices) {
            usedItems.add(index);
            const craft = craftOf(items[index]!);
            if (craft >= 0) usedCrafts.add(craft);
        }
    };
    const internCraft = (craft: unknown): number => {
        const craftJson = JSON.stringify(craft);
        let index = craftIndex.get(craftJson);
        if (index === undefined) {
            index = crafts.length;
            crafts.push(craftJson);
            craftIndex.set(craftJson, index);
        }
        usedCrafts.add(index);
        return index;
    };
    const internItem = (item: StoredItem): number => {
        // Replacing an existing key's value keeps its position, so the rebuilt JSON is identical.
        const stored = isPlainObject(item.Craft) ? { ...item, Craft: internCraft(item.Craft) } : item;
        const itemJson = JSON.stringify(stored);
        let index = itemIndex.get(itemJson);
        if (index === undefined) {
            index = items.length;
            items.push(itemJson);
            itemIndex.set(itemJson, index);
        }
        usedItems.add(index);
        return index;
    };

    let pooled = 0;
    let raw = 0;
    const expectedOutfits: unknown[] = [];
    const toVerify: { indices: number[]; json: string; ref: string }[] = [];
    const outfitRefs: (string | null)[] = [];
    const outfits: CompactOutfit[] = legacy.outfits.map((outfit) => {
        const known = cachedIndices(outfit?.data);
        if (known) {
            pooled++;
            markUsed(known);
            expectedOutfits.push(outfit);
            outfitRefs.push(outfit.data);
            return { ...outfit, data: known };
        }
        const decoded = decodeOutfitData(outfit?.data);
        if (!decoded) {
            raw++;
            expectedOutfits.push(outfit);
            outfitRefs.push(null);
            return { ...outfit } as CompactOutfit;
        }
        pooled++;
        const ref = refFor(decoded.json);
        const indices = decoded.items.map(internItem);
        expectedOutfits.push({ ...outfit, data: ref });
        outfitRefs.push(ref);
        toVerify.push({ indices, json: decoded.json, ref });
        return { ...outfit, data: indices };
    });

    items.forEach((_, index) => {
        if (!usedItems.has(index)) items[index] = null;
    });
    crafts.forEach((_, index) => {
        if (!usedCrafts.has(index)) crafts[index] = null;
    });
    trimTrailingHoles(items);
    trimTrailingHoles(crafts);

    const outfitSegments: string[] = [];
    for (let start = 0; start < outfits.length; start += OUTFITS_PER_SEGMENT) {
        outfitSegments.push(compressSegment(JSON.stringify(outfits.slice(start, start + OUTFITS_PER_SEGMENT))));
    }
    const store: PackedStore = {
        v: FORMAT_VERSION,
        top: { ...legacy, outfits: 0 },
        o: outfitSegments,
        i: packPool(items, ITEMS_PER_SEGMENT),
        c: packPool(crafts, CRAFTS_PER_SEGMENT)
    };
    const packed = MAGIC + JSON.stringify(store);

    // Fresh pool: full read-back. Otherwise only new or changed outfits are rebuilt; the others were checked before.
    const expected = JSON.stringify({ ...legacy, outfits: expectedOutfits });
    if (!base && unpack(packed).json !== expected) throw new Error("Compact store does not restore the outfits exactly, write cancelled");
    for (const outfit of base ? toVerify : []) {
        if (rebuildOutfitJson(outfit.indices, items, crafts) !== outfit.json) {
            throw new Error(`Outfit ${outfit.ref} does not rebuild exactly, write cancelled`);
        }
    }

    // The full read-back may have opened a new lineage: record indices in this pool's one.
    outfits.forEach((outfit, index) => {
        const ref = outfitRefs[index];
        if (ref && Array.isArray(outfit.data)) indicesByRef.set(ref, { lineage, indices: outfit.data });
    });

    const state: PoolState = { items, crafts, lineage };
    return {
        packed,
        json: expected,
        state,
        stats: {
            outfits: outfits.length,
            pooled,
            raw,
            uniqueItems: items.filter((entry) => entry !== null).length,
            uniqueCrafts: crafts.filter((entry) => entry !== null).length,
            holes: holeCount(state)
        }
    };
}

/** Stored value to store JSON (one reference per outfit) and pools. `bypassMemo` really decompresses every segment. */
export function unpack(packed: string, bypassMemo = false): { json: string; state: PoolState } {
    const magic = MAGICS.find((prefix) => packed.startsWith(prefix));
    if (!magic) throw new Error("Unknown storage value");
    const store = JSON.parse(packed.slice(magic.length)) as PackedStore;
    if (!isPlainObject(store) || store.v !== FORMAT_VERSION) throw new Error("Unknown storage format");

    const crafts = unpackPool(store.c, bypassMemo);
    const items = unpackPool(store.i, bypassMemo);
    const restoreItem = (index: number): unknown => {
        const stored = items.parsed[index];
        if (!isPlainObject(stored)) throw new Error(`Item ${index} missing from storage`);
        if (typeof stored.Craft !== "number") return stored;
        const craft = crafts.parsed[stored.Craft];
        if (!isPlainObject(craft)) throw new Error(`Craft ${stored.Craft} missing from storage`);
        return { ...stored, Craft: craft };
    };

    const lineage = ++lineageCounter;
    const outfits: LegacyOutfit[] = [];
    for (const segment of store.o) {
        for (const outfit of JSON.parse(decompressSegment(segment, bypassMemo)) as CompactOutfit[]) {
            if (!Array.isArray(outfit.data)) {
                outfits.push(outfit as LegacyOutfit);
                continue;
            }
            const ref = refFor(JSON.stringify(outfit.data.map(restoreItem)));
            indicesByRef.set(ref, { lineage, indices: outfit.data });
            outfits.push({ ...outfit, data: ref } as LegacyOutfit);
        }
    }
    return { json: JSON.stringify({ ...store.top, outfits }), state: { items: items.json, crafts: crafts.json, lineage } };
}
