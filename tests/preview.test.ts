import { describe, expect, it } from "vitest";
import { mirrorArousal } from "@/ui/preview";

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
