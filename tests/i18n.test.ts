import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en.json";
import fr from "@/i18n/locales/fr.json";
import type { Dictionary } from "@/i18n/translator";

function keysOf(dictionary: Dictionary, prefix = ""): string[] {
    return Object.entries(dictionary).flatMap(([key, value]) => (typeof value === "string" ? [`${prefix}${key}`] : keysOf(value, `${prefix}${key}.`)));
}

function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((name) => {
        const path = join(directory, name);
        if (statSync(path).isDirectory()) return sourceFiles(path);
        return path.endsWith(".ts") ? [path] : [];
    });
}

/** Literal keys only: templated ones (`codes.${error}`) are checked through their known values below. */
function usedKeys(): string[] {
    const pattern = /\bt\(\s*"([a-z_]+(?:\.[a-z_]+)+)"/g;
    return sourceFiles("src").flatMap((file) => [...readFileSync(file, "utf8").matchAll(pattern)].map((match) => match[1]));
}

const TEMPLATED = [
    ...["empty", "format", "not_outfit", "invalid_items"].map((key) => `codes.${key}`),
    ...["empty", "too_long", "reserved"].map((key) => `names.${key}`),
    ...["clothing", "cosplay", "hair", "body", "restraints", "collar", "piercings", "locks"].map((key) => `options.sections.${key}`),
    ...["keep", "apply", "remove"].map((key) => `options.legend_${key}`),
    ...["locked", "fixed", "keep", "apply", "remove"].map((key) => `options.state_${key}`),
    ...["az", "recent", "size"].map((key) => `folders.sort_${key}`),
    ...["zones", "blocked", "locks", "dogs", "save", "appearance", "codes", "clear", "new"].map((key) => `studio.help_${key}`)
];

describe("translations", () => {
    const english = new Set(keysOf(en));

    it("define every key the code uses", () => {
        const missing = [...new Set([...usedKeys(), ...TEMPLATED])].filter((key) => !english.has(key));
        expect(missing).toEqual([]);
    });

    it("are complete in French", () => {
        const french = new Set(keysOf(fr));
        expect([...english].filter((key) => !french.has(key))).toEqual([]);
        expect([...french].filter((key) => !english.has(key))).toEqual([]);
    });
});
