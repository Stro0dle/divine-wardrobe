import { beforeEach, describe, expect, it } from "vitest";
import { applyItems, captureItems, decompressProperties, filteredItems, groupsToEmpty, lockTypesOf, markMannequin, normalizeItem, partialCraft, restoreProperties, sameCraft, sectionOf, shouldApplyGroup } from "@/outfits/apply";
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

    it("drops fields of the wrong type instead of passing them to BC", () => {
        const item = normalizeItem({ Name: "Rope", Group: "ItemArms", Color: [1, 2], Difficulty: "9", Property: "Tight", Craft: ["x"] });
        expect(item).toEqual({ Name: "Rope", Group: "ItemArms", Color: undefined, Difficulty: undefined, Property: undefined, Craft: undefined });
        expect(normalizeItem({ Name: "Rope", Group: "ItemArms", Difficulty: Infinity }).Difficulty).toBeUndefined();
        expect(normalizeItem({ Name: 5, Group: null }).Name).toBeUndefined();
    });

    it("survives an entry that is not an object", () => {
        expect(normalizeItem(null as unknown as Record<string, unknown>).Name).toBeUndefined();
    });
});

describe("restoreProperties safety", () => {
    it("never writes onto the prototype", () => {
        const item = { Asset: { Name: "Collar", Archetype: undefined }, Property: {} } as unknown as Item;
        const saved = JSON.parse('{"__proto__": {"polluted": true}, "OverridePriority": 2}') as ItemProperties;
        restoreProperties({} as Character, item, saved);
        expect(item.Property).toEqual({ OverridePriority: 2 });
        expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
        expect(Object.getPrototypeOf(item.Property)).toBe(Object.prototype);
    });

    it("ignores saved properties that are not an object", () => {
        const item = { Asset: { Name: "Collar", Archetype: undefined }, Property: {} } as unknown as Item;
        restoreProperties({} as Character, item, "Tight" as unknown as ItemProperties);
        expect(item.Property).toEqual({});
    });
});

describe("applyItems safety", () => {
    let sanitized: string[];
    let craftStatus: number;
    let failOn: string | null;
    const target = { Appearance: [] as Item[], AssetFamily: "Female3DCG" } as unknown as Character;
    const wornItem = (name: string, group: string) => ({ Asset: { Name: name, Difficulty: 0, Group: { Name: group, Category: "Item" } }, Property: {} }) as unknown as Item;

    beforeEach(() => {
        sanitized = [];
        craftStatus = 2;
        failOn = null;
        Object.assign(globalThis, {
            AssetGroup: [],
            Player: { MemberNumber: 1, AssetFamily: "Female3DCG", Appearance: [] },
            SkillGetLevel: () => 0,
            TightenLoosenItemMinimumDifficulty: -10,
            CharacterNickname: () => "Me",
            AssetGet: (_family: string, group: string, name: string) => ({ Name: name, Difficulty: 0, Group: { Name: group, Category: "Item" } }),
            CraftingValidate: () => craftStatus,
            CraftingStatusType: { OK: 2, ERROR: 1, CRITICAL_ERROR: 0 },
            ExtendedItemInit: () => false,
            ValidationSanitizeProperties: (_c: Character, item: Item) => {
                sanitized.push(item.Asset.Name);
                return false;
            },
            InventoryGet: (c: Character, group: string) => c.Appearance.find((item) => item.Asset.Group.Name === group) ?? null,
            InventoryItemHasEffect: () => false,
            InventoryWear: (c: Character, name: string, group: string, _color: unknown, _difficulty: unknown, _member: unknown, craft: unknown) => {
                if (name === failOn) throw new Error("BC refused");
                const item = { ...wornItem(name, group), Craft: craft ?? undefined } as Item;
                c.Appearance.push(item);
                return item;
            },
            InventoryLock: () => undefined,
            ValidationDeleteLock: () => undefined,
            CharacterRefresh: () => undefined,
            CharacterLoadEffect: () => undefined,
            PoseRefresh: () => undefined,
            CharacterLoadCanvas: () => undefined,
            ServerPlayerIsInChatRoom: () => false
        });
        target.Appearance = [wornItem("OldRope", "ItemArms")];
    });

    it("runs BC's own checks on every worn item", () => {
        applyItems(target, [{ Name: "Rope", Group: "ItemArms" }, { Name: "Collar", Group: "ItemNeck" }]);
        expect(sanitized).toEqual(["Rope", "Collar"]);
    });

    it("leaves locks on a mannequin to BC: it is never sent, and BC would judge them against a member-less character", () => {
        const mannequin = { Appearance: [] as Item[], AssetFamily: "Female3DCG" } as unknown as Character;
        markMannequin(mannequin);
        applyItems(mannequin, [{ Name: "Rope", Group: "ItemArms" }]);
        expect(sanitized).toEqual([]);
        expect(mannequin.Appearance.map((item) => item.Asset.Name)).toEqual(["Rope"]);
    });

    it("drops a craft BC cannot repair", () => {
        craftStatus = 0;
        applyItems(target, [{ Name: "Rope", Group: "ItemArms", Craft: { Name: "Bad" } as CraftingItem }]);
        expect(target.Appearance[0].Craft).toBeUndefined();
    });

    it("keeps a craft BC can repair", () => {
        craftStatus = 1;
        applyItems(target, [{ Name: "Rope", Group: "ItemArms", Craft: { Name: "Fixable" } as CraftingItem }]);
        expect(target.Appearance[0].Craft?.Name).toBe("Fixable");
    });

    it("rounds and clamps the saved tightness", () => {
        applyItems(target, [{ Name: "Rope", Group: "ItemArms", Difficulty: 2.6 }, { Name: "Collar", Group: "ItemNeck", Difficulty: 99 }]);
        expect(target.Appearance.map((item) => item.Difficulty)).toEqual([3, 4]);
    });

    it("keeps the worn hair when the outfit's is unknown to the game", () => {
        const known = AssetGet;
        Object.assign(globalThis, { AssetGet: (family: IAssetFamily, group: AssetGroupName, name: string) => (name === "Gone" ? null : known(family, group, name)) });
        target.Appearance = [wornItem("MyHair", "HairFront"), wornItem("MyModHair", "新前发_Luzi")];
        applyItems(target, [{ Name: "Gone", Group: "HairFront" }, { Name: "Rope", Group: "ItemArms" }]);
        expect(target.Appearance.map((item) => item.Asset.Name)).toEqual(["MyHair", "MyModHair", "Rope"]);
    });

    it("leaves the character as she was when an item fails", () => {
        const before = target.Appearance;
        failOn = "Collar";
        expect(() => applyItems(target, [{ Name: "Rope", Group: "ItemArms" }, { Name: "Collar", Group: "ItemNeck" }])).toThrow("BC refused");
        expect(target.Appearance).toBe(before);
        expect(target.Appearance.map((item) => item.Asset.Name)).toEqual(["OldRope"]);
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

    it("takes off add-on hair, eyes and body only over what the outfit brings", () => {
        stubGroups();
        const look = ["新前发_Luzi", "新前发_Luzi_stack", "新后发_Luzi", "左眼_Luzi", "右眼_Luzi", "动物身体_Luzi"].map((name) => worn(name, "Appearance"));
        const emptied = (...groups: string[]) => [...groupsToEmpty(look, groups.map((Group) => ({ Name: "New", Group })), () => true)].filter((name) => name.includes("Luzi")).sort();
        expect(emptied("HairFront")).toEqual(["新前发_Luzi", "新前发_Luzi_stack"]);
        expect(emptied("HairBack")).toEqual(["新后发_Luzi"]);
        expect(emptied("Eyes", "Eyes2")).toEqual(["右眼_Luzi", "左眼_Luzi"]);
        expect(emptied("BodyUpper")).toEqual(["动物身体_Luzi"]);
        expect(emptied("Cloth")).toEqual([]);
    });

    it("keeps add-on hair over the front hair the player kept", () => {
        stubGroups();
        const keepFront = (group: string) => group !== "HairFront";
        const items = [{ Name: "New", Group: "HairFront" }, { Name: "New", Group: "HairBack" }];
        expect([...groupsToEmpty([worn("新前发_Luzi", "Appearance")], items, keepFront)]).toEqual(["HairBack"]);
    });

    it("never takes off a slot the outfit fills but the player kept", () => {
        stubGroups();
        const keepNeck = (group: string) => group !== "ItemNeck";
        expect([...groupsToEmpty(wearing, outfit, keepNeck, new Set(["ItemNeck"]))]).toEqual(["Cloth"]);
    });
});

describe("decompressProperties", () => {
    const asset = { Name: "RuffledDress", Layer: [{ Name: "Bodice" }, { Name: "Skirt" }] } as unknown as Asset;
    // Stands in for BC's reader: per-layer records arrive as "Bodice=12" strings in exported codes.
    const perLayer = {
        decompress(prop: unknown, { asset: read }: { asset: Asset }) {
            if (read !== asset) throw new Error("wrong asset");
            if (typeof prop !== "string") return { OverridePriority: prop };
            const [layer, value] = prop.split("=");
            return { OverridePriority: { [layer]: Number(value) } };
        }
    };
    const plain = { decompress: (prop: unknown) => ({ Opacity: prop }) };
    const broken = { decompress: () => { throw new Error("unreadable"); } };

    beforeEach(() => {
        Object.assign(globalThis, { PropertyData: { OverridePriority: perLayer, Opacity: plain, LayerRotation: broken } });
    });

    it("reads back per-layer values BC compressed into a string", () => {
        const saved = { OverridePriority: "Bodice=12", Opacity: 0.5 } as unknown as ItemProperties;
        expect(decompressProperties(asset, saved)).toEqual({ OverridePriority: { Bodice: 12 }, Opacity: 0.5 });
    });

    it("leaves readable values, unknown keys and unreadable ones as saved", () => {
        const saved = { OverridePriority: { Skirt: 3 }, Custom: "x", LayerRotation: "??" } as unknown as ItemProperties;
        expect(decompressProperties(asset, saved)).toEqual({ OverridePriority: { Skirt: 3 }, Custom: "x", LayerRotation: "??" });
    });

    it("drops keys that would reach the prototype", () => {
        const saved = JSON.parse('{"__proto__": {"polluted": true}, "Opacity": 1}') as ItemProperties;
        const result = decompressProperties(asset, saved);
        expect(result).toEqual({ Opacity: 1 });
        expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
    });

    it("returns the input when there is nothing to read or BC's reader is missing", () => {
        expect(decompressProperties(asset, undefined)).toBeUndefined();
        delete (globalThis as { PropertyData?: unknown }).PropertyData;
        const saved = { OverridePriority: "Bodice=12" } as unknown as ItemProperties;
        expect(decompressProperties(asset, saved)).toBe(saved);
    });
});
