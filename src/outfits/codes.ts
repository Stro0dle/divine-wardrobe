import { normalizeItem } from "./apply";
import type { OutfitItem } from "./types";

export type CodeResult = { items: OutfitItem[] } | { error: "empty" | "format" | "not_outfit" | "invalid_items" };

/** Reads a BCX outfit code (LZString base64 of an item array). */
export function decodeCode(code: string): CodeResult {
    const trimmed = code.trim();
    if (!trimmed) return { error: "empty" };
    let json: string | null;
    try {
        json = LZString.decompressFromBase64(trimmed);
    } catch {
        return { error: "format" };
    }
    if (!json) return { error: "format" };
    if (!json.startsWith("[")) return { error: "not_outfit" };
    let items: unknown;
    try {
        items = JSON.parse(json);
    } catch {
        return { error: "format" };
    }
    if (!Array.isArray(items) || !items.every((item) => item && typeof item === "object")) return { error: "not_outfit" };
    const normalized = (items as Record<string, unknown>[]).map(normalizeItem);
    const valid = normalized.every((item) => typeof item.Name === "string" && typeof item.Group === "string");
    return valid ? { items: normalized } : { error: "invalid_items" };
}

export function encodeItems(items: OutfitItem[]): string {
    return LZString.compressToBase64(JSON.stringify(items));
}
