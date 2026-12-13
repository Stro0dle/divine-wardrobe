/** Every player-visible name and storage key lives here. No BC globals: imported by unit tests. */

declare const __MOD_VERSION__: string | undefined;

export const MOD_NAME = "Divine Wardrobe";

/** SDK name and settings identifier. */
export const MOD_KEY = "DIVINE_WARDROBE";

export const MOD_VERSION: string = typeof __MOD_VERSION__ === "string" ? __MOD_VERSION__ : "0.0.0-dev";

/** Chat command, without the slash. */
export const COMMAND = "dwardrobe";

/** localStorage key prefix, followed by the member number. */
export const STORAGE_PREFIX = "DivineWardrobe_";

/** BC Outfit Manager keys, read to import its outfits. Never written. */
export const BCOM_STORAGE_PREFIXES = { compact: "BCOM_OutfitStore_", legacy: "OutfitManager_" } as const;

export const WARDROBE_SCREEN = "DivineWardrobe";
export const STUDIO_SCREEN = "DivineWardrobeStudio";

export const MAIN_FOLDER = "Main";

export const LIMITS = {
    outfits: 1000,
    outfitName: 50,
    folderName: 30,
    hint: 140,
    passwordMin: 4,
    passwordMax: 8,
    /** Milliseconds. */
    timerMin: 5 * 60_000
} as const;

/** Lowercase names refused for outfits and folders. */
export const RESERVED_NAMES: readonly string[] = ["main", "default", "temp", "backup", "export", "import"];
