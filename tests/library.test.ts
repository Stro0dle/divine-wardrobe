import { beforeEach, describe, expect, it } from "vitest";
import LZString from "lz-string";
import { checkName, mainFolderName, outfitsIn, restoreBackup, setMainFolderName } from "@/outfits/library";
import { exportStore, loadStore, normalize, store } from "@/storage/store";
import { FakeStorage } from "./setup";

const MEMBER = 1234;
const code = (color: string) => LZString.compressToBase64(JSON.stringify([{ Name: "Bra1", Group: "Bra", Color: color }]));

beforeEach(() => {
    Object.assign(globalThis, { localStorage: new FakeStorage() });
    loadStore(MEMBER);
});

describe("default drawer name", () => {
    it("is null until the player names it, then survives a cold read", () => {
        expect(mainFolderName()).toBeNull();
        setMainFolderName("Dolls");
        expect(mainFolderName()).toBe("Dolls");
        expect(loadStore(MEMBER).store.settings.mainFolderName).toBe("Dolls");
    });

    it("only changes the shown name: outfits stay in Main, as BCOM and backups expect", () => {
        restoreBackup(normalize({ outfits: [{ name: "Red", folder: "Main", data: code("#FF0000") }], folders: ["Main"] }), "replace");
        setMainFolderName("Dolls");
        expect(store().folders).toEqual(["Main"]);
        expect(outfitsIn("Main").map((outfit) => outfit.name)).toEqual(["Red"]);
        expect(exportStore().outfits[0].folder).toBe("Main");
        expect(exportStore().settings.mainFolderName).toBe("Dolls");
    });

    it("goes back to the default with null", () => {
        setMainFolderName("Dolls");
        setMainFolderName(null);
        expect(mainFolderName()).toBeNull();
        expect("mainFolderName" in store().settings).toBe(false);
    });

    it("comes back from a backup: always when replacing, only if unnamed when merging", () => {
        const backup = normalize({ outfits: [], folders: ["Main"], settings: { mainFolderName: "From file" } });
        restoreBackup(backup, "merge_keep");
        expect(mainFolderName()).toBe("From file");
        setMainFolderName("Mine");
        restoreBackup(backup, "merge_replace");
        expect(mainFolderName()).toBe("Mine");
        restoreBackup(backup, "replace");
        expect(mainFolderName()).toBe("From file");
    });

    it("may use a reserved word, which other drawers may not", () => {
        expect(checkName("Default", "folder")).toEqual({ error: "reserved" });
        expect(checkName("Default", "folder", true)).toEqual({ name: "Default" });
    });
});
