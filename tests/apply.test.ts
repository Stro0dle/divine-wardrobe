import { describe, expect, it } from "vitest";
import { normalizeItem, partialCraft, restoreProperties, sameCraft } from "@/outfits/apply";

const crafter = { name: "Me", number: 1 };

const fullCraft = {
    Name: "Silk rope",
    Description: "Soft",
    MemberName: "Ann",
    MemberNumber: 42,
    Private: false,
    Effects: { Secure: 1 },
    Partial: false,
    Item: "HempRope",
    Color: "#FF0000",
    Lock: "MetalPadlock",
    TypeRecord: { typed: 3 },
    ItemProperty: { OverridePriority: 12 }
} as unknown as CraftingItem;

describe("partialCraft", () => {
    it("drops the presets a full craft would re-apply over the saved state", () => {
        const craft = partialCraft(fullCraft, crafter) as unknown as Record<string, unknown>;
        expect(Object.keys(craft).sort()).toEqual(["Description", "Effects", "MemberName", "MemberNumber", "Name", "Private"]);
        expect(craft.Effects).toEqual({ Secure: 1 });
        expect(craft.Effects).not.toBe(fullCraft.Effects);
    });

    it("keeps the old Property field and fills what BC requires", () => {
        const craft = partialCraft({ Name: "Old", Property: "Arousing" } as unknown as CraftingItem, crafter);
        expect(craft).toMatchObject({ Name: "Old", Property: "Arousing", Description: "", Private: false, Effects: {}, MemberNumber: 1, MemberName: "Me" });
    });
});

describe("sameCraft", () => {
    it("matches a full craft with what a worn item keeps of it", () => {
        expect(sameCraft(fullCraft, partialCraft(fullCraft, crafter))).toBe(true);
        expect(sameCraft(fullCraft, { ...fullCraft, Name: "Other" })).toBe(false);
        expect(sameCraft(null, undefined)).toBe(true);
        expect(sameCraft(fullCraft, null)).toBe(false);
    });
});

describe("restoreProperties", () => {
    const worn = () => ({ Asset: { Name: "Collar", Archetype: undefined }, Property: { Effect: [] } }) as unknown as Item;
    const target = {} as Character;

    it("keeps layering and effects, leaves locks to the padlock step", () => {
        const item = worn();
        const saved = {
            OverridePriority: { Belt: 7 },
            LayerTranslationX: { Belt: 4 },
            Opacity: 0.5,
            Effect: ["GagHeavy", "Lock"],
            LockedBy: "MetalPadlock",
            Password: "SECRET",
            Expression: "Angry"
        } as unknown as ItemProperties;
        restoreProperties(target, item, saved);
        expect(item.Property).toEqual({ OverridePriority: { Belt: 7 }, LayerTranslationX: { Belt: 4 }, Opacity: 0.5, Effect: ["GagHeavy"] });
    });

    it("does nothing without saved properties", () => {
        const item = worn();
        restoreProperties(target, item, undefined);
        expect(item.Property).toEqual({ Effect: [] });
    });
});

describe("restoreProperties with options", () => {
    const target = {} as Character;
    const typed = () => ({ Asset: { Name: "BallGag", Archetype: "typed" }, Property: {} }) as unknown as Item;
    /** Stands in for BC: sets the record and the option's effects, or refuses `refused`. */
    function stubOptions(refused?: string): void {
        Object.assign(globalThis, {
            ExtendedItemTypeToRecord: (_asset: Asset, type: string) => ({ typed: Number(type.replace(/\D/g, "")) }),
            ExtendedItemSetOptionByRecord: (_c: Character, item: Item, record: TypeRecord) => {
                if (refused && record.typed === Number(refused)) return;
                item.Property = { ...item.Property, TypeRecord: { ...record }, Effect: record.typed ? ["GagHeavy"] : [] };
            }
        });
    }

    it("lets the options' effects win over stale saved ones", () => {
        stubOptions();
        const item = typed();
        restoreProperties(target, item, { TypeRecord: { typed: 2 }, Effect: [], OverridePriority: 5 } as ItemProperties);
        expect(item.Property).toEqual({ TypeRecord: { typed: 2 }, Effect: ["GagHeavy"], OverridePriority: 5 });
    });

    it("keeps the saved effects when BC refuses an option", () => {
        stubOptions("2");
        const item = typed();
        restoreProperties(target, item, { TypeRecord: { typed: 2 }, Effect: ["GagLight"] } as ItemProperties);
        expect(item.Property).toEqual({ TypeRecord: { typed: 2 }, Effect: ["GagLight"] });
    });

    it("converts an old Type", () => {
        stubOptions();
        const item = typed();
        restoreProperties(target, item, { Type: "Tight1" } as unknown as ItemProperties);
        expect(item.Property).toEqual({ TypeRecord: { typed: 1 }, Effect: ["GagHeavy"] });
    });
});

describe("normalizeItem", () => {
    it("reads the short format", () => {
        const craft = { Name: "Belt", Item: "ModularChastityBelt" };
        const item = normalizeItem({ N: "ModularChastityBelt", G: "ItemPelvis", C: ["#CC43C8"], P: { TypeRecord: { a: 1 } }, K: craft });
        expect(item).toEqual({ Name: "ModularChastityBelt", Group: "ItemPelvis", Color: ["#CC43C8"], Difficulty: undefined, Property: { TypeRecord: { a: 1 } }, Craft: craft });
    });
});
