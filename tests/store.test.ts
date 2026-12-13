import { beforeEach, describe, expect, it } from "vitest";
import LZString from "lz-string";
import { commit, exportStore, loadStore, mergeInto, normalize, storageKey, store } from "@/storage/store";
import { FakeStorage } from "./setup";

const MEMBER = 1234;
const code = (color: string) => LZString.compressToBase64(JSON.stringify([{ Name: "Bra1", Group: "Bra", Color: color }]));
const bcomStore = () => ({
    outfits: [{ name: "Red", folder: "Main", data: code("#FF0000") }, { name: "Blue", data: code("#0000FF") }],
    folders: ["Main", "Default", "⬆️ Return to Main Folder"],
    settings: { hasUsedOutfitManager: true }
});

let storage: FakeStorage;
beforeEach(() => {
    storage = new FakeStorage();
    Object.assign(globalThis, { localStorage: storage });
});

describe("wardrobe store", () => {
    it("starts empty without BC Outfit Manager data", () => {
        const { store: loaded, imported } = loadStore(MEMBER);
        expect(imported).toBe(0);
        expect(loaded.outfits).toEqual([]);
        expect(loaded.folders).toEqual(["Main"]);
    });

    it("imports BC Outfit Manager outfits once, without touching them", () => {
        const legacy = JSON.stringify(bcomStore());
        storage.setItem(`OutfitManager_${MEMBER}`, legacy);
        const { store: loaded, imported } = loadStore(MEMBER);
        expect(imported).toBe(2);
        expect(loaded.folders).toEqual(["Main"]);
        expect(loaded.outfits.map((outfit) => outfit.folder)).toEqual(["Main", "Main"]);
        expect(storage.getItem(`OutfitManager_${MEMBER}`)).toBe(legacy);
        expect(storage.getItem(storageKey(MEMBER))).not.toBeNull();
        expect(loadStore(MEMBER).imported).toBe(0);
    });

    it("saves and reads back cold", () => {
        loadStore(MEMBER);
        commit((wardrobe) => wardrobe.outfits.push({ name: "Green", folder: "Main", data: code("#00FF00") }));
        const cold = loadStore(MEMBER).store;
        expect(cold.outfits.map((outfit) => outfit.name)).toEqual(["Green"]);
        expect(exportStore().outfits[0].data).toBe(code("#00FF00"));
    });

    it("keeps the previous state when storage is full", () => {
        loadStore(MEMBER);
        commit((wardrobe) => wardrobe.outfits.push({ name: "Green", folder: "Main", data: code("#00FF00") }));
        storage.quota = storage.used();
        expect(() => commit((wardrobe) => {
            wardrobe.outfits.push({ name: "Big", folder: "Main", data: LZString.compressToBase64(JSON.stringify([{ Name: "x".repeat(5000), Group: "Bra" }])) });
        })).toThrow();
        expect(store().outfits.map((outfit) => outfit.name)).toEqual(["Green"]);
    });

    it("merges with renaming", () => {
        const target = normalize({ outfits: [{ name: "Red", folder: "Main", data: code("#FF0000") }], folders: ["Main"] });
        const extra = normalize({ outfits: [{ name: "Red", data: code("#FF0000") }, { name: "Red", data: code("#000000") }], folders: ["Main", "Work"] });
        expect(mergeInto(target, extra)).toBe(1);
        expect(target.outfits.map((outfit) => outfit.name)).toEqual(["Red", "Red (2)"]);
        expect(target.folders).toEqual(["Main", "Work"]);
    });
});
