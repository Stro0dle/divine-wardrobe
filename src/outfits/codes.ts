import { normalizeItem } from "./apply";
import type { OutfitItem } from "./types";

export type CodeResult = { items: OutfitItem[] } | { error: "empty" | "format" | "not_outfit" | "invalid_items" };

/** The item list of parsed JSON: an array, or an object holding one (`Appearance`, `items`). */
function itemList(parsed: unknown): unknown[] | null {
    if (Array.isArray(parsed)) return parsed;
    if (!parsed || typeof parsed !== "object") return null;
    const { Appearance, items } = parsed as { Appearance?: unknown; items?: unknown };
    if (Array.isArray(Appearance)) return Appearance;
    return Array.isArray(items) ? items : null;
}

function decompress(code: string): string | null {
    try {
        return LZString.decompressFromBase64(code) || null;
    } catch {
        return null;
    }
}

/** Reads an outfit code: BCX's LZString base64 of an item array, or the same JSON as plain text. */
export function decodeCode(code: string): CodeResult {
    const trimmed = code.trim();
    if (!trimmed) return { error: "empty" };
    const json = /^[[{]/.test(trimmed) ? trimmed : decompress(trimmed);
    if (!json) return { error: "format" };
    let parsed: unknown;
    try {
        parsed = JSON.parse(json);
    } catch {
        return { error: "format" };
    }
    const items = itemList(parsed);
    if (!items || !items.every((item) => item && typeof item === "object")) return { error: "not_outfit" };
    const normalized = (items as Record<string, unknown>[]).map(normalizeItem);
    const valid = normalized.every((item) => typeof item.Name === "string" && typeof item.Group === "string");
    return valid ? { items: normalized } : { error: "invalid_items" };
}

export function encodeItems(items: OutfitItem[]): string {
    return LZString.compressToBase64(JSON.stringify(items));
}
