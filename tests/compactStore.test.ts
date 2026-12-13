import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import LZString from "lz-string";
import { isPacked, materialize, outfitJson, pack, toBase64, unpack } from "@/storage/compactStore";

/** Folder of real backup files to round-trip, optional. */
const BACKUPS = process.env.DW_BACKUPS ?? "";

interface StoreJson { outfits: { name: string; folder?: string; data: string }[]; folders?: string[] }
const parse = <T>(text: string) => JSON.parse(text) as T;

function backupFiles(): string[] {
    if (!existsSync(BACKUPS) || !statSync(BACKUPS).isDirectory()) return [];
    return readdirSync(BACKUPS).filter((name) => name.endsWith(".json")).map((name) => `${BACKUPS}/${name}`);
}

function legacyOf(file: string): string | null {
    const backup = parse<{ data?: StoreJson } & Partial<StoreJson>>(readFileSync(file, "utf8"));
    const legacy = backup.data ?? backup;
    return Array.isArray(legacy?.outfits) ? JSON.stringify(legacy) : null;
}

function sample(): string {
    const items = (color: string) => LZString.compressToBase64(JSON.stringify([
        { Name: "Bra1", Group: "Bra", Color: color },
        { Name: "Cuffs", Group: "ItemArms", Craft: { Name: "Shiny", Description: "A long craft description", Effects: {} } }
    ]));
    return JSON.stringify({
        outfits: [
            { name: "One", folder: "Main", data: items("#111111") },
            { name: "Two", folder: "Main", data: items("#222222") },
            { name: "Three", folder: "Work", data: items("#111111") }
        ],
        folders: ["Main", "Work"],
        settings: { lastVersion: "1" }
    });
}

describe("compact store", () => {
    it("restores a store exactly", () => {
        const json = sample();
        const { packed, stats } = pack(json, null);
        expect(isPacked(packed)).toBe(true);
        expect(materialize(unpack(packed, true).json)).toBe(json);
        expect(stats.uniqueCrafts).toBe(1);
    });

    it("reads BC Outfit Manager values", () => {
        const { packed } = pack(sample(), null);
        const bcom = `BCOM2:${packed.slice(packed.indexOf(":") + 1)}`;
        expect(materialize(unpack(bcom).json)).toBe(sample());
    });

    it("keeps working after edits on the read-back store", () => {
        const first = pack(sample(), null);
        const read = parse<StoreJson>(first.json);
        expect(read.outfits.every((outfit: { data: string }) => outfit.data.startsWith("dw:"))).toBe(true);
        read.outfits[0].name = "Renamed";
        read.outfits.splice(1, 1);
        const items = parse<{ Color?: string }[]>(outfitJson(read.outfits[0].data)!);
        items[0].Color = "#ABCDEF";
        read.outfits.push({ name: "New", folder: "Main", data: LZString.compressToBase64(JSON.stringify(items)) });
        const truth = materialize(JSON.stringify(read));
        const second = pack(JSON.stringify(read), first.state);
        expect(materialize(unpack(second.packed, true).json)).toBe(truth);
    });

    it("gives the original code back", () => {
        const original = parse<StoreJson>(sample()).outfits[1].data;
        const read = parse<StoreJson>(pack(sample(), null).json);
        expect(toBase64(read.outfits[1].data)).toBe(original);
    });

    const files = backupFiles();
    it.skipIf(files.length === 0)(`round-trips ${files.length} real backups`, () => {
        for (const file of files) {
            const json = legacyOf(file);
            if (!json) continue;
            const { packed, state, json: read } = pack(json, null);
            expect(materialize(unpack(packed, true).json), file).toBe(json);

            const edited = parse<StoreJson>(read);
            if (edited.outfits.length < 3) continue;
            edited.outfits.splice(Math.floor(edited.outfits.length / 2), 1);
            edited.outfits[0].name += " (renamed)";
            edited.outfits[2].data = edited.outfits[0].data;
            edited.folders = [...(edited.folders ?? ["Main"]), "Test"];
            edited.outfits[1].folder = "Test";
            const truth = materialize(JSON.stringify(edited));
            const saved = pack(JSON.stringify(edited), state);
            expect(materialize(unpack(saved.packed, true).json), file).toBe(truth);
        }
    }, 120_000);
});
