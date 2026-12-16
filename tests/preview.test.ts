import { beforeEach, describe, expect, it, vi } from "vitest";
import { invalidatePreview, mirrorArousal, previewOf } from "@/ui/preview";

describe("mirrorArousal", () => {
    it("keeps the player's zones so mods reading them on an Edged outfit do not crash", () => {
        const player = { Active: "Hybrid", Zone: "fghij", Activity: "abc", Fetish: "xyz", Progress: 80, VibratorLevel: 3, OrgasmStage: 1 } as unknown as ArousalSettingsType;
        const mirror = mirrorArousal(player);
        expect(mirror.Zone).toBe("fghij");
        expect(mirror.Activity).toBe("abc");
        expect(mirror.Fetish).toBe("xyz");
        expect(mirror).toMatchObject({ Active: "Inactive", Progress: 0, VibratorLevel: 0, OrgasmStage: 0 });
    });

    it("is a copy: the player's settings are untouched", () => {
        const player = { Active: "Hybrid", Zone: "fghij", Progress: 80 } as unknown as ArousalSettingsType;
        mirrorArousal(player).Zone = "changed";
        expect(player).toEqual({ Active: "Hybrid", Zone: "fghij", Progress: 80 });
    });

    it("fills missing strings, like a simple character's empty settings", () => {
        const mirror = mirrorArousal({});
        expect(mirror.Zone).toBe("");
        expect(mirror.Zone.length).toBe(0);
        expect(mirrorArousal(undefined).Fetish).toBe("");
    });
});

describe("previewOf", () => {
    const bundle = vi.fn((appearance: Item[]) => appearance.map((item) => ({ Name: item.Asset.Name })));
    const wearer = () => ({
        MemberNumber: 7,
        AssetFamily: "Female3DCG",
        IsPlayer: () => false,
        Appearance: [{ Asset: { Name: "Dress", Group: { Name: "Cloth" } }, Color: "#FF0000", Difficulty: 0, Property: { wceOverrideHide: ["Skirt"] } }]
    }) as unknown as Character;

    beforeEach(() => {
        bundle.mockClear();
        invalidatePreview();
        Object.assign(globalThis, {
            Player: { MemberNumber: 42, ArousalSettings: {} },
            CharacterLoadSimple: () => ({}),
            ServerAppearanceBundle: bundle,
            ServerBundledItemToAppearanceItem: () => null,
            CharacterLoadEffect: () => {},
            PoseRefresh: () => {},
            CharacterLoadCanvas: () => {}
        });
    });

    it("keeps the cached preview when nothing changed", () => {
        const target = wearer();
        previewOf(target, null);
        previewOf(target, null);
        expect(bundle).toHaveBeenCalledTimes(1);
    });

    it("rebuilds when a worn item changes color", () => {
        const target = wearer();
        previewOf(target, null);
        target.Appearance[0].Color = ["#00FF00"];
        previewOf(target, null);
        expect(bundle).toHaveBeenCalledTimes(2);
    });

    it("rebuilds when WCE hidden layers change", () => {
        const target = wearer();
        previewOf(target, null);
        (target.Appearance[0].Property as Record<string, unknown>).wceOverrideHide = ["Skirt", "Belt"];
        previewOf(target, null);
        expect(bundle).toHaveBeenCalledTimes(2);
    });
});
