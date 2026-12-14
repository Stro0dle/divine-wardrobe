import { describe, expect, it } from "vitest";
import { captureItems, filteredItems, groupsToEmpty, lockTypesOf, normalizeItem, partialCraft, restoreProperties, sameCraft, sectionOf, shouldApplyGroup } from "@/outfits/apply";
import type { OutfitItem } from "@/outfits/types";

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

/** Stands in for BC's groups: only the flags sectionOf and shouldApplyGroup read. */
function stubGroups(): void {
    const group = (Name: string, Category: string, flags: Partial<AssetGroup> = {}) => ({ Name, Category, ...flags });
    Object.assign(globalThis, {
        AssetGroup: [
            group("Cloth", "Appearance", { Clothing: true }),
            group("Wings", "Appearance", { Clothing: true, BodyCosplay: true }),
            group("HairFront", "Appearance"),
            group("Eyes", "Appearance"),
            group("ItemArms", "Item"),
            group("ItemNeck", "Item"),
            group("ItemNeckAccessories", "Item"),
            group("ItemNipplesPiercings", "Item"),
            group("ItemVulvaPiercings", "Item")
        ]
    });
}

describe("sectionOf", () => {
    it("sorts groups like BCX's import categories", () => {
        stubGroups();
        expect(["Cloth", "Wings", "HairFront", "Eyes", "ItemArms", "ItemNeck", "ItemNeckAccessories", "ItemNipplesPiercings", "ItemVulvaPiercings"].map(sectionOf))
            .toEqual(["clothing", "cosplay", "hair", "body", "restraints", "collar", "collar", "piercings", "piercings"]);
    });

    it("sorts the slots of echo-clothing-ext and SCE even when they are not loaded", () => {
        stubGroups();
        expect(["Cloth_笨笨蛋Luzi", "Wings_笨笨蛋Luzi", "新前发_Luzi_stack", "左眼_Luzi", "Liquid2_Luzi", "长袖子_Luzi"].map(sectionOf))
            .toEqual(["clothing", "cosplay", "hair", "body", "cosplay", "clothing"]);
        expect(["Cloth_SCE", "BodyMarkings2_SCE", "Unknown_Slot"].map(sectionOf)).toEqual(["clothing", "body", "body"]);
    });

    it("leaves cosplay items alone on someone who blocks them", () => {
        stubGroups();
        expect(shouldApplyGroup(false, new Set(), false, true)("Wings")).toBe(false);
        expect(shouldApplyGroup(false, new Set(), false, true)("Cloth")).toBe(true);
        expect(shouldApplyGroup(false, new Set(), false, false)("Wings")).toBe(true);
    });
});

describe("locks by type", () => {
    const locked = (Group: string, lock: string): OutfitItem => ({
        Name: "Thing", Group, Property: { Effect: ["Lock"], LockedBy: lock, LockMemberNumber: 5, Password: "SECRET" } as unknown as ItemProperties
    });

    it("lists the outfit's lock types once each", () => {
        expect(lockTypesOf([locked("ItemArms", "PasswordPadlock"), locked("ItemNeck", "MetalPadlock"), locked("ItemNeckAccessories", "MetalPadlock"), { Name: "Shirt", Group: "Cloth" }]))
            .toEqual(["MetalPadlock", "PasswordPadlock"]);
    });

    it("leaves skipped lock types off a filtered copy", () => {
        stubGroups();
        const me = { Appearance: [] as Item[], IsPlayer: () => true, MemberNumber: 1 } as unknown as Character;
        Object.assign(globalThis, { Player: me });
        const items = filteredItems(me, [locked("ItemArms", "PasswordPadlock"), locked("ItemNeck", "MetalPadlock")], new Set(), false, new Set(["PasswordPadlock"]));
        expect(items.find((item) => item.Group === "ItemArms")?.Property).toBeUndefined();
        expect(items.find((item) => item.Group === "ItemNeck")?.Property?.LockedBy).toBe("MetalPadlock");
    });
});

describe("saving", () => {
    const worn = (Name: string, Group: string, Category: string, flags: Partial<AssetGroup> = {}) =>
        ({ Asset: { Name, Group: { Name: Group, Category, ...flags } }, Color: "#0000FF" }) as unknown as Item;

    it("keeps someone else's hair and body, not the player's", () => {
        const me = { Appearance: [worn("HairFront1", "HairFront", "Appearance")], IsPlayer: () => true, MemberNumber: 1 } as unknown as Character;
        Object.assign(globalThis, { Player: me });
        const her = {
            Appearance: [worn("HairFront7", "HairFront", "Appearance"), worn("Eyes5", "Eyes", "Appearance"), worn("Dress", "Cloth", "Appearance", { Clothing: true })],
            IsPlayer: () => false,
            MemberNumber: 2
        } as unknown as Character;
        expect(captureItems(her).map((item) => item.Name)).toEqual(["HairFront7", "Eyes5", "Dress"]);
    });
});

describe("what wearing empties", () => {
    const worn = (Group: string, Category: string, flags: Partial<AssetGroup> = {}) =>
        ({ Asset: { Name: "Worn", Group: { Name: Group, Category, ...flags } } }) as unknown as Item;
    const wearing = [worn("Cloth", "Appearance", { Clothing: true }), worn("ItemArms", "Item"), worn("ItemNeck", "Item"), worn("ItemVulvaPiercings", "Item")];
    const outfit: OutfitItem[] = [{ Name: "Rope", Group: "ItemNeck" }];

    it("keeps worn restraints the outfit has nothing for, unless taken off", () => {
        stubGroups();
        expect([...groupsToEmpty(wearing, outfit, () => true)].sort()).toEqual(["Cloth", "ItemNeck"]);
        expect([...groupsToEmpty(wearing, outfit, () => true, new Set(["ItemArms"]))].sort()).toEqual(["Cloth", "ItemArms", "ItemNeck"]);
    });

    it("never takes off a slot the outfit fills but the player kept", () => {
        stubGroups();
        const keepNeck = (group: string) => group !== "ItemNeck";
        expect([...groupsToEmpty(wearing, outfit, keepNeck, new Set(["ItemNeck"]))]).toEqual(["Cloth"]);
    });
});
