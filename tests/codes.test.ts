import { describe, expect, it } from "vitest";
import { decodeCode, encodeItems } from "@/outfits/codes";
import type { OutfitItem } from "@/outfits/types";

const items: OutfitItem[] = [
    { Name: "Cuffs", Group: "ItemArms", Color: "#111111", Property: { OverridePriority: 12 } },
    { Name: "Bra1", Group: "Bra" }
];

describe("outfit codes", () => {
    it("reads a compressed code", () => {
        expect(decodeCode(encodeItems(items))).toEqual({ items: [expect.objectContaining(items[0]), expect.objectContaining(items[1])] });
    });

    it("reads plain JSON: an item list, or an object holding Appearance or items", () => {
        const expected = { items: [expect.objectContaining(items[0]), expect.objectContaining(items[1])] };
        expect(decodeCode(` ${JSON.stringify(items)}\n`)).toEqual(expected);
        expect(decodeCode(JSON.stringify({ Appearance: items }))).toEqual(expected);
        expect(decodeCode(JSON.stringify({ items }))).toEqual(expected);
    });

    it("reads the short item format in JSON", () => {
        expect(decodeCode(JSON.stringify([{ N: "Cuffs", G: "ItemArms", C: "#222222" }]))).toEqual({
            items: [expect.objectContaining({ Name: "Cuffs", Group: "ItemArms", Color: "#222222" })]
        });
    });

    it("refuses what is not an outfit", () => {
        expect(decodeCode("  ")).toEqual({ error: "empty" });
        expect(decodeCode("[not json")).toEqual({ error: "format" });
        expect(decodeCode("!!!")).toEqual({ error: "format" });
        expect(decodeCode(JSON.stringify({ outfits: [] }))).toEqual({ error: "not_outfit" });
        expect(decodeCode(JSON.stringify([1, 2]))).toEqual({ error: "not_outfit" });
        expect(decodeCode(JSON.stringify([{ Name: "Cuffs" }]))).toEqual({ error: "invalid_items" });
    });
});
