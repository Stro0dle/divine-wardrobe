/** Runs dist/bundle.js in a fake BC page, through login, to catch errors that unit tests miss. */
import fs from "node:fs";
import vm from "node:vm";
import LZString from "lz-string";

const code = fs.readFileSync("dist/bundle.js", "utf8");
const errors = [];
const commands = [];
const noop = () => undefined;

const element = () => ({
    style: { setProperty: noop }, classList: { add: noop, remove: noop }, dataset: {},
    setAttribute: noop, getAttribute: () => null, append: noop, appendChild: noop, addEventListener: noop, remove: noop, querySelectorAll: () => []
});

/** Functions the mod hooks: the mod SDK refuses to hook a missing one. */
const HOOKED = [
    "GameKeyDown", "TextLoad", "DialogDraw", "DialogLeave", "DialogLeaveFocusItem", "CommonSetScreen", "DrawCharacter", "DrawItemPreview",
    "DrawAssetGroupZone", "AppearanceGroupAllowed", "InventoryIsPermissionBlocked", "InventoryCheckLimitedPermission",
    "CharacterAppearanceSetHeightModifiers"
];

const storage = new Map();
const sandbox = {
    console: { log: noop, info: noop, debug: noop, warn: noop, error: (...args) => errors.push(args.map(String).join(" ")) },
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    TextEncoder, TextDecoder, URL, crypto, structuredClone, LZString,
    alert: (message) => errors.push(`alert: ${message}`),
    performance: { now: () => 0 },
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) },
    ImportBondageCollege: noop,
    GameVersion: "R134",
    TranslationLanguage: "EN",
    CommonGetFontName: () => "Arial",
    ServerIsLoggedInAsync: () => Promise.resolve(true),
    Player: { MemberNumber: 1, ExtensionSettings: {}, AssetFamily: "Female3DCG", Appearance: [] },
    CommandCombine: (command) => commands.push(...[command].flat()),
    ServerPlayerChatRoom: { register: noop },
    CharacterGetCurrentHandlers: {},
    Layering: { RegisterExitCallbacks: noop },
    document: { head: element(), body: element(), documentElement: element(), getElementById: () => null, createElement: element, createElementNS: element, querySelectorAll: () => [] }
};
for (const name of HOOKED) sandbox[name] = noop;
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

try {
    vm.runInNewContext(code, sandbox, { filename: "bundle.js" });
    await new Promise((resolve) => setTimeout(resolve, 500));
} catch (error) {
    errors.push(`uncaught ${error?.name ?? "error"}: ${String(error?.message ?? error).slice(0, 300)}`);
}

const mods = sandbox.bcModSdk?.getModsInfo?.() ?? [];
if (!mods.some((mod) => mod.name === "Divine Wardrobe")) errors.push(`mod not registered (registered: ${JSON.stringify(mods)})`);
for (const screen of ["DivineWardrobe", "DivineWardrobeStudio"]) {
    for (const part of ["Load", "Run", "Click", "Unload"]) {
        if (typeof sandbox[`${screen}${part}`] !== "function") errors.push(`${screen}${part} missing`);
    }
}
if (!commands.some((command) => command.Tag === "dwardrobe")) errors.push("/dwardrobe not registered");
if (typeof sandbox.CharacterGetCurrentHandlers.DivineWardrobeStudio !== "function") errors.push("Studio character handler missing");

if (errors.length > 0) {
    console.error("Bundle smoke test failed:");
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
}
console.log("Bundle smoke test passed: the mod starts after login and registers its screens and command.");
