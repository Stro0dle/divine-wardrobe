import { beforeEach, describe, expect, it } from "vitest";
import { applyItems, restoreProperties, serializeItem } from "@/outfits/apply";
import { decodeCode, encodeItems } from "@/outfits/codes";
import { outfitJson, pack, unpack } from "@/storage/compactStore";
import { startStudio, stopStudio, studio } from "@/studio/state";
import type { OutfitItem } from "@/outfits/types";

/** WCE's per-item hidden layers: the groups this item hides. */
const HIDE = ["ItemNeck", "Cloth"] as AssetGroupName[];

type WceProperties = ItemProperties & { wceOverrideHide?: AssetGroupName[] };
const hideOf = (property: ItemProperties | undefined) => (property as WceProperties | undefined)?.wceOverrideHide;

const wornCollar = () => ({
    Asset: { Name: "LeatherCollar", Group: { Name: "ItemNeck", Category: "Item" } },
    Color: "#000000",
    Property: { OverridePriority: 3, wceOverrideHide: [...HIDE] }
}) as unknown as Item;

/** Stands in for BC: just enough of it for applyItems on a plain character. */
function stubWearing(target: Character): void {
    Object.assign(globalThis, {
        AssetGroup: [],
        Player: { MemberNumber: 1, AssetFamily: "Female3DCG", Appearance: [] },
        SkillGetLevel: () => 0,
        CharacterNickname: () => "Me",
        AssetGet: (_family: string, group: string, name: string) => ({ Name: name, Group: { Name: group, Category: "Item" }, Archetype: undefined }),
        CraftingValidate: () => 2,
        CraftingStatusType: { OK: 2, ERROR: 1, CRITICAL_ERROR: 0 },
        ExtendedItemInit: () => false,
        ValidationSanitizeProperties: () => false,
        InventoryGet: (c: Character, group: string) => c.Appearance.find((item) => item.Asset.Group.Name === group) ?? null,
        InventoryItemHasEffect: () => false,
        InventoryWear: (c: Character, name: string, group: string) => {
            const item = { Asset: { Name: name, Group: { Name: group, Category: "Item" } }, Property: {} } as unknown as Item;
            c.Appearance.push(item);
            return item;
        },
        InventoryLock: () => undefined,
        ValidationDeleteLock: () => undefined,
        CharacterRefresh: () => undefined,
        ServerPlayerIsInChatRoom: () => false
    });
    target.Appearance = [];
}

describe("WCE hidden layers through the pipeline", () => {
    it("are kept when saving a worn item, as a copy", () => {
        const worn = wornCollar();
        const saved = serializeItem(worn)!;
        expect(hideOf(saved.Property)).toEqual(HIDE);
        hideOf(worn.Property)!.push("Socks" as AssetGroupName);
        // The spread in serializeItem is shallow: the array is shared with the worn item.
        expect(hideOf(saved.Property)).toEqual([...HIDE, "Socks"]);
    });

    it("survive an outfit code", () => {
        const items = [serializeItem(wornCollar())!];
        const decoded = decodeCode(encodeItems(items));
        expect("items" in decoded && hideOf(decoded.items[0].Property)).toEqual(HIDE);
    });

    it("survive the compact store", () => {
        const items = [serializeItem(wornCollar())!, serializeItem(wornCollar())!];
        const legacy = JSON.stringify({ outfits: [{ name: "Hidden", data: encodeItems(items) }], folders: ["Main"] });
        const { packed } = pack(legacy);
        const store = JSON.parse(unpack(packed, true).json) as { outfits: { data: string }[] };
        const restored = JSON.parse(outfitJson(store.outfits[0].data)!) as OutfitItem[];
        expect(restored.map((item) => hideOf(item.Property))).toEqual([HIDE, HIDE]);
    });

    it("come back on the worn item, which never shares them with the saved outfit", () => {
        const target = { Appearance: [] as Item[], AssetFamily: "Female3DCG" } as unknown as Character;
        stubWearing(target);
        const decoded = decodeCode(encodeItems([serializeItem(wornCollar())!]));
        const outfit = "items" in decoded ? decoded.items : [];
        applyItems(target, outfit);
        const worn = target.Appearance[0];
        expect(hideOf(worn.Property)).toEqual(HIDE);
        hideOf(worn.Property)!.push("Socks" as AssetGroupName);
        expect(hideOf(outfit[0].Property)).toEqual(HIDE);
    });

    it("restoreProperties alone copies them over as they are", () => {
        const worn = { Asset: { Name: "LeatherCollar", Archetype: undefined }, Property: {} } as unknown as Item;
        restoreProperties({} as Character, worn, { wceOverrideHide: [...HIDE] } as WceProperties);
        expect(hideOf(worn.Property)).toEqual(HIDE);
    });
});

describe("Studio mannequin", () => {
    beforeEach(() => {
        const player = {
            MemberNumber: 1,
            Appearance: [{ Asset: { Name: "Body", Group: { Name: "BodyUpper", IsItem: () => false } } }],
            ActivePose: [],
            ArousalSettings: {},
            CanInteract: () => false
        };
        Object.assign(globalThis, {
            Player: player,
            CharacterAppearanceForceUpCharacter: -1,
            CharacterLoadSimple: (name: string) => ({ Name: name, AccountName: name, Appearance: [], IsPlayer: () => false }),
            CharacterLoadCanvas: () => undefined,
            CharacterLoadEffect: () => undefined,
            PoseRefresh: () => undefined
        });
    });

    it("announces WCE's layeringHide, so WCE shows its Hide tab", () => {
        startStudio(null);
        const capabilities = (studio.dummy as unknown as { BCECapabilities?: string[] }).BCECapabilities;
        expect(capabilities).toContain("layeringHide");
        stopStudio();
    });

    it("with no outfit, starts from a copy of the player as she is", () => {
        startStudio(null);
        const dummy = studio.dummy!;
        expect(dummy.Appearance.map((item) => item.Asset.Name)).toEqual(["Body"]);
        expect(dummy.Appearance[0]).not.toBe(Player.Appearance[0]);
        stopStudio();
    });

    it("runs no item scripts, so vibrators on it never post to the room", () => {
        startStudio(null);
        const dummy = studio.dummy!;
        dummy.RunScripts = true;
        expect(dummy.RunScripts).toBe(false);
        stopStudio();
    });
});
