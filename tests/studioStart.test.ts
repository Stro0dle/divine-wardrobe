import { beforeEach, describe, expect, it, vi } from "vitest";
import LZString from "lz-string";
import { captureItems } from "@/outfits/apply";
import { forgetMissingRestraints, hasUnsavedChanges, importItems, missingCount, startStudio, stopStudio, studio, studioItems } from "@/studio/state";
import type { Outfit } from "@/storage/store";
import type { OutfitItem } from "@/outfits/types";

const outfits = new Map<string, Outfit>();
vi.mock("@/outfits/library", () => ({ findOutfit: (name: string) => outfits.get(name) ?? null }));

interface FakeGroup { Name: string; Category: "Appearance" | "Item"; AllowNone: boolean; Clothing: boolean; IsItem: () => boolean }

const group = (Name: string, AllowNone: boolean, Clothing = false): FakeGroup =>
    ({ Name, Category: "Appearance", AllowNone, Clothing, IsItem: () => false });

/** Required body slots, optional ones (markings, an add-on's eyes), and clothing. */
const GROUPS = [
    group("BodyUpper", false),
    group("Eyes", false),
    group("BodyMarkings", true),
    group("FaceMarkings", true),
    group("左眼_Luzi", true),
    group("Cloth", true, true)
];
const groupNamed = (name: string) => GROUPS.find((g) => g.Name === name)!;

const asset = (groupName: string, name: string) => ({ Name: name, Group: groupNamed(groupName), Archetype: undefined });
const worn = (groupName: string, name: string, color?: string) => ({ Asset: asset(groupName, name), Color: color, Property: undefined }) as unknown as Item;
const entry = (Group: string, Name: string): OutfitItem => ({ Name, Group });
const saveOutfit = (name: string, items: OutfitItem[]) => outfits.set(name, { name, data: LZString.compressToBase64(JSON.stringify(items)) });

const groupsOf = (character: Character) => character.Appearance.map((item) => item.Asset.Group.Name).sort();
const nameIn = (character: Character, groupName: string) => character.Appearance.find((item) => item.Asset.Group.Name === groupName)?.Asset.Name;

/** The player's own look: body, markings, an add-on's eye, a dress. */
const playerLook = () => [
    worn("BodyUpper", "PlayerBody"),
    worn("Eyes", "PlayerEyes"),
    worn("BodyMarkings", "ToeNails", "#FF547E"),
    worn("FaceMarkings", "FiveStar", "#660000"),
    worn("左眼_Luzi", "Jade"),
    worn("Cloth", "PlayerDress")
];

beforeEach(() => {
    outfits.clear();
    Object.assign(globalThis, {
        AssetGroup: GROUPS,
        Player: { MemberNumber: 1, AssetFamily: "Female3DCG", Appearance: playerLook(), ActivePose: [], ArousalSettings: {}, CanInteract: () => false },
        CharacterAppearanceForceUpCharacter: -1,
        CharacterLoadSimple: (name: string) => ({ Name: name, AccountName: name, AssetFamily: "Female3DCG", Appearance: [], IsPlayer: () => false }),
        CharacterLoadCanvas: () => undefined,
        CharacterLoadEffect: () => undefined,
        CharacterRefresh: () => undefined,
        CharacterNickname: () => "Me",
        PoseRefresh: () => undefined,
        SkillGetLevel: () => 0,
        ServerPlayerIsInChatRoom: () => false,
        AssetGet: (_family: string, groupName: string, name: string) => (GROUPS.some((g) => g.Name === groupName) ? asset(groupName, name) : null),
        InventoryGet: (c: Character, groupName: string) => c.Appearance.find((item) => item.Asset.Group.Name === groupName) ?? null,
        InventoryItemHasEffect: () => false,
        InventoryWear: (c: Character, name: string, groupName: string, color: ItemColor | null) => {
            const item = { Asset: asset(groupName, name), Color: color ?? "Default", Property: {} } as unknown as Item;
            c.Appearance = [...c.Appearance.filter((other) => other.Asset.Group.Name !== groupName), item];
            return item;
        },
        ExtendedItemInit: () => false,
        ValidationSanitizeProperties: () => false,
        CraftingValidate: () => 2,
        CraftingStatusType: { OK: 2, ERROR: 1, CRITICAL_ERROR: 0 }
    });
});

describe("Opening an outfit in the Studio", () => {
    it("leaves off the player's optional slots that an outfit with a body has removed", () => {
        saveOutfit("Doll", [entry("BodyUpper", "DollBody"), entry("Eyes", "DollEyes"), entry("Cloth", "Latex")]);
        startStudio("Doll");
        const dummy = studio.dummy!;
        expect(groupsOf(dummy)).toEqual(["BodyUpper", "Cloth", "Eyes"]);
        expect(nameIn(dummy, "BodyUpper")).toBe("DollBody");
        expect(nameIn(dummy, "Cloth")).toBe("Latex");
        stopStudio();
    });

    it("still fills a required slot the outfit lacks with the player's", () => {
        saveOutfit("NoEyes", [entry("BodyUpper", "DollBody"), entry("Cloth", "Latex")]);
        startStudio("NoEyes");
        expect(nameIn(studio.dummy!, "Eyes")).toBe("PlayerEyes");
        stopStudio();
    });

    it("keeps the outfit's own markings and add-on eyes", () => {
        saveOutfit("Marked", [entry("BodyUpper", "DollBody"), entry("BodyMarkings", "Stripes"), entry("左眼_Luzi", "Ruby")]);
        startStudio("Marked");
        const dummy = studio.dummy!;
        expect(nameIn(dummy, "BodyMarkings")).toBe("Stripes");
        expect(nameIn(dummy, "左眼_Luzi")).toBe("Ruby");
        expect(nameIn(dummy, "FaceMarkings")).toBeUndefined();
        stopStudio();
    });

    it("dresses a clothes-only outfit on the player's whole body, as before", () => {
        saveOutfit("Dress", [entry("Cloth", "Latex")]);
        startStudio("Dress");
        const dummy = studio.dummy!;
        expect(groupsOf(dummy)).toEqual(["BodyMarkings", "BodyUpper", "Cloth", "Eyes", "FaceMarkings", "左眼_Luzi"]);
        expect(nameIn(dummy, "Cloth")).toBe("Latex");
        expect(nameIn(dummy, "BodyMarkings")).toBe("ToeNails");
        stopStudio();
    });

    it("keeps removed slots removed after saving and opening again", () => {
        startStudio(null);
        const dummy = studio.dummy!;
        dummy.Appearance = dummy.Appearance.filter((item) => !["BodyMarkings", "FaceMarkings", "左眼_Luzi"].includes(item.Asset.Group.Name));
        saveOutfit("Cleaned", captureItems(dummy));
        stopStudio();

        startStudio("Cleaned");
        expect(groupsOf(studio.dummy!)).toEqual(["BodyUpper", "Cloth", "Eyes"]);
        stopStudio();
    });

    it("keeps items the game cannot find when saving, without calling it a change", () => {
        saveOutfit("Echo", [entry("BodyUpper", "DollBody"), entry("Eyes", "GoneEyes"), entry("Cloth_SCE", "Kimono"), entry("ItemMod", "Rope")]);
        const find = AssetGet;
        Object.assign(globalThis, { AssetGet: (family: IAssetFamily, groupName: AssetGroupName, name: string) => (name === "GoneEyes" ? null : find(family, groupName, name)) });
        startStudio("Echo");
        expect(missingCount()).toBe(3);
        expect(hasUnsavedChanges()).toBe(false);
        // The player's eyes stand in for the outfit's, and are not saved in their place.
        expect(nameIn(studio.dummy!, "Eyes")).toBe("PlayerEyes");
        expect(studioItems().map((item) => item.Name)).toEqual(["DollBody", "GoneEyes", "Kimono", "Rope"]);

        const dummy = studio.dummy!;
        dummy.Appearance = [...dummy.Appearance.filter((item) => item.Asset.Group.Name !== "Eyes"), worn("Eyes", "ChosenEyes")];
        forgetMissingRestraints();
        expect(studioItems().map((item) => item.Name)).toEqual(["DollBody", "ChosenEyes", "Kimono"]);

        expect(importItems(dummy, [entry("Cloth", "Latex"), entry("Shoes_SCE", "Geta")])).toBe(1);
        expect(studioItems().map((item) => item.Name)).toEqual(["DollBody", "ChosenEyes", "Latex", "Geta"]);
        stopStudio();
        expect(missingCount()).toBe(0);
    });

    it("never edits the player's own items", () => {
        saveOutfit("Doll", [entry("BodyUpper", "DollBody"), entry("Cloth", "Latex")]);
        startStudio("Doll");
        expect(Player.Appearance.map((item) => item.Asset.Name)).toEqual(["PlayerBody", "PlayerEyes", "ToeNails", "FiveStar", "Jade", "PlayerDress"]);
        stopStudio();
    });
});
