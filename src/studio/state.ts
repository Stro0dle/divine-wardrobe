import { applyItems, captureItems, groupOf, markMannequin, markOwnDummy, normalizeItem, refreshPreview, sectionOf, serializeItem } from "@/outfits/apply";
import { unknownItems } from "@/outfits/missing";
import { session } from "@/outfits/session";
import { findOutfit } from "@/outfits/library";
import { outfitItems } from "@/storage/store";
import { logger } from "@/sdk/log";
import type { OutfitItem } from "@/outfits/types";

export type StudioMode = "items" | "locks" | "extended" | "color" | "layering" | "appearance";

export const studio = {
    dummy: null as Character | null,
    group: null as AssetGroup | null,
    mode: "items" as StudioMode,
    /** In extended mode: the lock's settings rather than the item's. */
    editingLock: false,
    extendedItem: null as Item | null,
    /** Frames left to refresh after wearing an item (multi-layer assets need a few). */
    refreshFrames: 0,
    /** Set while our own zones are drawn; other zone draws on the dummy are skipped. */
    drawingZones: false
};

export const STAGE = { x: 250, y: 0, zoom: 1 } as const;

/** As in the game's own item menu: the tint square is as tall as the panel is wide, so a wider or shorter one has to scroll. */
export const COLOR_BOX = [1090, 15, 885, 970] as const;

export const inStudioMode = (...modes: StudioMode[]) => modes.includes(studio.mode);

export function equipped(): Item | null {
    if (!studio.dummy || !studio.group) return null;
    return InventoryGet(studio.dummy, studio.group.Name) ?? null;
}

/** Runs `action` with the player able to use her hands: the Studio dresses a mannequin, not her. */
export function withFreeHands<T>(action: () => T): T {
    const original = Player.CanInteract;
    Player.CanInteract = () => true;
    try {
        return action();
    } finally {
        Player.CanInteract = original;
    }
}

/** BC's extended item screens read CurrentCharacter all along. */
export function asCurrent<T>(action: () => T): T {
    const saved = CurrentCharacter;
    CurrentCharacter = studio.dummy;
    try {
        return withFreeHands(action);
    } finally {
        CurrentCharacter = saved;
    }
}

let savedIsPlayer: (() => boolean) | null = null;

/** BC's appearance screen shows its full layout only for the player. */
export function borrowIsPlayer(active: boolean): void {
    const dummy = studio.dummy;
    if (!dummy) return;
    if (active && !savedIsPlayer) {
        savedIsPlayer = dummy.IsPlayer;
        dummy.IsPlayer = (() => true) as Character["IsPlayer"];
    }
    if (!active && savedIsPlayer) {
        dummy.IsPlayer = savedIsPlayer as Character["IsPlayer"];
        savedIsPlayer = null;
    }
}

/** A copy of the player's look, every item kept: the mannequin must never edit her own items. */
const ownLook = (): Item[] =>
    Player.Appearance.map((item) => ({
        ...item,
        Color: structuredClone(item.Color),
        Property: structuredClone(item.Property),
        Craft: structuredClone(item.Craft)
    }));
const withoutItems = () => ownLook().filter((item) => !item.Asset.Group.IsItem());

function createDummy(): Character {
    const dummy = CharacterLoadSimple("DivineWardrobe_Studio");
    markMannequin(dummy);
    const shape = dummy as Character & Record<string, unknown>;
    dummy.HeightRatio = Player.HeightRatio;
    dummy.HeightModifier = 3;
    shape.HeightRatioProportion = 1;
    dummy.MustDraw = true;
    dummy.AllowItem = true;
    shape.Wardrobe = Player.Wardrobe;
    shape.WardrobeCharacterNames = Player.WardrobeCharacterNames;
    dummy.Inventory = Player.Inventory;
    dummy.Crafting = Player.Crafting;
    dummy.ActivePose = [...(Player.ActivePose ?? [])];
    dummy.PermissionItems = {};
    shape.LimitedItems = {};
    shape.BlockItems = [];
    dummy.OnlineSharedSettings = { AllowFullWardrobeAccess: true, BlockBodyCosplay: false, ItemsAffectExpressions: false } as CharacterOnlineSharedSettings;
    dummy.LabelColor = Player.LabelColor;
    dummy.Ownership = Player.Ownership;
    dummy.Lovership = Player.Lovership ?? [];
    shape.Difficulty = Player.Difficulty ?? {};
    shape.Game = Player.Game ?? {};
    dummy.ArousalSettings = structuredClone(Player.ArousalSettings);
    // Enables WCE's "Hide" tab in the layering screen (WCE only shows it for characters announcing this).
    shape.BCECapabilities = ["layeringHide"];
    markOwnDummy(dummy);
    // Poses must not move the mannequin (BC keeps its MemberNumber-less NPCs upright the same way).
    CharacterAppearanceForceUpCharacter = dummy.MemberNumber as number;
    return dummy;
}

/** Saved with a body (Studio and wardrobe saves keep the whole look), rather than clothes only. */
const hasBody = (items: readonly OutfitItem[]) => items.some((item) => item?.Group === "BodyUpper");

/**
 * The player's look under an outfit. When the outfit carries its own body, her optional slots it leaves empty
 * (markings, add-on eyes...) are left off: they were removed from it, and would come back on every opening.
 */
function baseFor(items: readonly OutfitItem[]): Item[] {
    const base = withoutItems();
    if (!hasBody(items)) return base;
    const inOutfit = new Set(items.map((item) => item?.Group));
    return base.filter((item) => !item.Asset.Group.AllowNone || inOutfit.has(item.Asset.Group.Name));
}

/** Items of the outfit the game cannot find, with what the mannequin wore in their slot instead (her own hair...). */
let missing: { item: OutfitItem; instead: string | null }[] = [];

const wornIn = (dummy: Character, group: string): string | null => {
    const item = dummy.Appearance.find((worn) => worn.Asset.Group.Name === group);
    return item ? JSON.stringify(serializeItem(item)) : null;
};

export const missingCount = () => missing.length;

function addMissing(dummy: Character, items: readonly OutfitItem[]): void {
    missing.push(...unknownItems(items, dummy.AssetFamily).map((item) => ({ item, instead: wornIn(dummy, item.Group) })));
}

/** What saving stores: the mannequin's items, and those the game cannot find unless something else was put in their slot. */
export function studioItems(): OutfitItem[] {
    const dummy = studio.dummy;
    if (!dummy) return [];
    const kept = missing.filter(({ item, instead }) => {
        const worn = wornIn(dummy, item.Group);
        return worn === null || worn === instead;
    }).map(({ item }) => item);
    const slots = new Set(kept.map((item) => item.Group));
    return [...captureItems(dummy).filter((item) => !slots.has(item.Group)), ...kept];
}

/** Puts a code's items on the mannequin; like worn ones, missing clothes and the slots it fills give way. */
export function importItems(dummy: Character, items: OutfitItem[]): number {
    applyItems(dummy, items, { refresh: "local" });
    const filled = new Set(items.map((item) => item.Group));
    missing = missing.filter(({ item }) => !filled.has(item.Group) && !["clothing", "cosplay"].includes(sectionOf(item.Group)));
    addMissing(dummy, items);
    return unknownItems(items, dummy.AssetFamily).length;
}

export function forgetMissingRestraints(): void {
    missing = missing.filter(({ item }) => groupOf(item.Group)?.Category !== "Item" && !item.Group.startsWith("Item"));
}

/** The chosen outfit, or a new one starting from the player as she is. */
function startingLook(dummy: Character, outfitName: string | null): void {
    session.studio.workInProgress = null;
    missing = [];
    const outfit = outfitName ? findOutfit(outfitName) : null;
    const raw = outfit ? outfitItems(outfit) : null;
    const items = raw ? raw.map(normalizeItem) : null;
    session.studio.editing = outfit && items ? outfit.name : null;
    dummy.Appearance = outfit && items ? baseFor(items) : ownLook();
    if (!outfit || !items) return;
    applyItems(dummy, items, { refresh: "local" });
    addMissing(dummy, items);
}

export function startStudio(outfitName: string | null): void {
    borrowIsPlayer(false);
    const dummy = createDummy();
    studio.dummy = dummy;
    studio.group = null;
    studio.mode = "items";
    studio.editingLock = false;
    studio.extendedItem = null;
    try {
        startingLook(dummy, outfitName);
    } catch (error) {
        logger.error("Studio: could not load the outfit", error);
        dummy.Appearance = withoutItems();
    }
    // Poses too: drawing alone left a kneeling player standing.
    refreshPreview(dummy);
    markSaved();
}

/** The mannequin's outfit as last loaded or saved, to tell whether leaving would lose changes. */
let savedLook: string | null = null;

const currentLook = () => (studio.dummy ? JSON.stringify(studioItems()) : null);

export function markSaved(): void {
    savedLook = currentLook();
}

export const hasUnsavedChanges = () => currentLook() !== savedLook;

export function stopStudio(): void {
    if (studio.dummy) session.studio.workInProgress = [...studio.dummy.Appearance];
    borrowIsPlayer(false);
    CharacterAppearanceForceUpCharacter = -1;
    missing = [];
    studio.dummy = null;
    studio.group = null;
    studio.mode = "items";
    studio.extendedItem = null;
    studio.editingLock = false;
}

export function resetToBlank(): void {
    if (!studio.dummy) return;
    session.studio.editing = null;
    session.studio.workInProgress = null;
    missing = [];
    studio.dummy.Appearance = withoutItems();
    studio.group = null;
    CharacterRefresh(studio.dummy, false);
    markSaved();
}

let changed: () => void = () => undefined;

export function onStudioChange(listener: () => void): void {
    changed = listener;
}

export const studioChanged = () => changed();
