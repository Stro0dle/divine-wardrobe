import { beforeEach, describe, expect, it } from "vitest";
import { importedItems, missingWhenWorn } from "@/outfits/missing";
import type { OutfitItem } from "@/outfits/types";

const GROUPS = [
    { Name: "Cloth", Category: "Appearance", Clothing: true },
    { Name: "HairFront", Category: "Appearance" },
    { Name: "Eyes", Category: "Appearance" }
];
const entry = (Group: string, Name: string): OutfitItem => ({ Name, Group });
const names = (items: readonly OutfitItem[] | undefined) => items?.map((item) => item.Name);
const temp = () => ({ AssetFamily: "Female3DCG", Appearance: [] }) as unknown as Character;
const FAMILY = "Female3DCG" as IAssetFamily;

/** Echo and SCE slots absent: those add-ons are not loaded. "Gone" is in no slot. */
const OUTFIT = [entry("Cloth", "Dress"), entry("HairFront", "Long"), entry("Eyes", "Gone"), entry("新前发_Luzi", "Echo"), entry("左眼_Luzi", "Jade"), entry("Cloth_SCE", "Kimono"), entry("Brand_New", "Thing")];

beforeEach(() => {
    Object.assign(globalThis, {
        AssetGroup: GROUPS,
        AssetGet: (_family: string, group: string, name: string) => {
            const Group = GROUPS.find((g) => g.Name === group);
            return Group && name !== "Gone" ? { Name: name, Group } : null;
        }
    });
});

describe("importing a code with items the game cannot find", () => {
    it("keeps them, body slots only when asked", () => {
        const clothes = importedItems(OUTFIT, false, temp());
        expect(names(clothes?.items)).toEqual(["Dress", "Long", "Echo", "Kimono", "Thing"]);
        expect(clothes?.missing).toBe(3);
        expect(names(importedItems(OUTFIT, true, temp())?.items)).toEqual(["Dress", "Long", "Gone", "Echo", "Jade", "Kimono", "Thing"]);
    });

    it("still refuses a code with nothing the game knows", () => {
        expect(importedItems([entry("Nope", "Nothing")], false, temp())).toBeNull();
    });
});

describe("items left out when wearing", () => {
    it("counts what should have been put on, not body slots left unticked", () => {
        expect(names(missingWhenWorn(OUTFIT, FAMILY, true, new Set(), () => true))).toEqual(["Echo", "Kimono", "Thing"]);
        expect(names(missingWhenWorn(OUTFIT, FAMILY, true, new Set(["Eyes"]), () => true))).toEqual(["Gone", "Echo", "Kimono", "Thing"]);
    });

    it("on someone else, does not count hair and body", () => {
        expect(names(missingWhenWorn(OUTFIT, FAMILY, false, new Set(), () => true))).toEqual(["Kimono", "Thing"]);
    });
});
