import { logger } from "@/sdk/log";
import { coveredSlots, modSection } from "./modSlots";
import { acceptsDivinePadlock, DIVINE_PADLOCK, LOCK_PROPERTIES, lockWornItem, savedLockName, stripLock, withPadlock, type PadlockChoice } from "./padlocks";
import type { OutfitItem } from "./types";

export type Section = "clothing" | "cosplay" | "hair" | "body" | "restraints" | "collar" | "piercings";

const COLLAR = new Set(["ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints"]);
const PIERCINGS = new Set(["ItemNipplesPiercings", "ItemVulvaPiercings"]);

const VANILLA_HAIR = new Set(["HairFront", "HairBack"]);
/** echo-clothing-ext's hair, drawn over the vanilla one; its copy groups ("_stack") draw from these. */
const MOD_HAIR = new Set(["新前发_Luzi", "新后发_Luzi", "额外头发_Luzi"]);
const isModHair = (name: string) => MOD_HAIR.has(name) || MOD_HAIR.has(groupOf(name)?.DynamicGroupName ?? "");
const isHairGroup = (name: string) => name.startsWith("Hair") || name === "Beard" || isModHair(name);
const isMainHair = (name: string) => VANILLA_HAIR.has(name) || isModHair(name);
const SKIPPED_PROPERTIES = new Set<string>([...LOCK_PROPERTIES, "Expression", "ExpressionTimer"]);

/** Characters made from the player's own data (Studio dummy, previews): dressed like the player, hair and body included. */
const ownDummies = new WeakSet<Character>();

const mannequins = new WeakSet<Character>();

/** Studio and mirror characters. No item scripts: BC runs them for MemberNumber-less characters, and vibrators then post to the room. */
export function markMannequin(character: Character): void {
    mannequins.add(character);
    Object.defineProperty(character, "RunScripts", { get: () => false, set: () => undefined, configurable: true });
}

export const isMannequin = (character: Character | null | undefined) => !!character && mannequins.has(character);

export function markOwnDummy(character: Character): void {
    ownDummies.add(character);
}

export function isOwnCharacter(character: Character): boolean {
    return character === Player || ownDummies.has(character) || character.IsPlayer() || character.MemberNumber === Player.MemberNumber;
}

export const groupOf = (name: string): AssetGroup | undefined => AssetGroup.find((group) => group.Name === name);

export function sectionOf(name: string): Section {
    const group = groupOf(name);
    // Add-on slot with the add-on not loaded: its table gives the section.
    if (!group) return modSection(name, sectionOf) ?? (isHairGroup(name) ? "hair" : "body");
    if (group.Category === "Item") return COLLAR.has(name) ? "collar" : PIERCINGS.has(name) ? "piercings" : "restraints";
    // Checked before Clothing: BC also flags cosplay groups (wings, tails...) as clothing.
    if (group?.BodyCosplay) return "cosplay";
    if (group?.Clothing) return "clothing";
    return isHairGroup(name) ? "hair" : "body";
}

const isAppearance = (group: AssetGroup | undefined) => group?.Category === "Appearance";
const isClothing = (group: AssetGroup | undefined) => isAppearance(group) && !!group?.Clothing;
const isBody = (name: string, group: AssetGroup | undefined) =>
    isAppearance(group) && !group?.Clothing && !group?.BodyCosplay && !isHairGroup(name);

export const blocksCosplay = (target: Character) => !isOwnCharacter(target) && target.OnlineSharedSettings?.BlockBodyCosplay === true;

/** Body slots are opt-in (in `toggled` = apply), others opt-out (in `toggled` = keep mine). On others, only clothing and restraints. */
export function shouldApplyGroup(own: boolean, toggled: ReadonlySet<string>, hairOnly: boolean, noCosplay = false): (name: string) => boolean {
    return (name) => {
        if (!name || (hairOnly && !isMainHair(name))) return false;
        const group = groupOf(name);
        if (!own && isAppearance(group) && !group?.Clothing) return false;
        if (noCosplay && group?.BodyCosplay) return false;
        return isBody(name, group) ? toggled.has(name) : !toggled.has(name);
    };
}

export function serializeItem(item: Item | undefined): OutfitItem | null {
    const group = item?.Asset?.Group?.Name;
    if (!item?.Asset?.Name || !group) return null;
    const color = item.Color as string | string[] | undefined;
    const keepColor = Array.isArray(color) || (typeof color === "string" && color !== "" && color.toLowerCase() !== "default");
    return {
        Name: item.Asset.Name,
        Group: group,
        Color: keepColor ? ((Array.isArray(color) ? [...color] : color) as ItemColor) : undefined,
        Difficulty: item.Difficulty || undefined,
        Property: item.Property ? { ...item.Property } : undefined,
        Craft: item.Craft ? ({ ...item.Craft } as CraftingItem) : undefined
    };
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** A string or a list of strings; anything else would be written onto the worn item as is. */
function colorOf(value: unknown): ItemColor | undefined {
    if (typeof value === "string") return value as ItemColor;
    return Array.isArray(value) && value.every((color) => typeof color === "string") ? (value as ItemColor) : undefined;
}

/**
 * Accepts the field names of older formats and imports, including the short one (N, G, C, D, P, K).
 * Codes come from anyone: a field of the wrong type is dropped, never passed on to BC.
 */
export function normalizeItem(raw: Record<string, unknown>): OutfitItem {
    if (!isPlainObject(raw)) return { Name: undefined as unknown as string, Group: undefined as unknown as string };
    const name = raw.Name ?? raw.name ?? raw.AssetName ?? raw.asset ?? raw.N;
    const group = raw.Group ?? raw.group ?? raw.AssetGroup ?? raw.Category ?? raw.G;
    const difficulty = raw.Difficulty ?? raw.difficulty ?? raw.D;
    const property = raw.Property ?? raw.property ?? raw.P;
    const craft = raw.Craft ?? raw.craft ?? raw.K;
    return {
        Name: (typeof name === "string" ? name : undefined) as string,
        Group: (typeof group === "string" ? group : undefined) as string,
        Color: colorOf(raw.Color ?? raw.color ?? raw.C),
        Difficulty: typeof difficulty === "number" && Number.isFinite(difficulty) ? difficulty : undefined,
        Property: isPlainObject(property) ? (property as ItemProperties) : undefined,
        Craft: isPlainObject(craft) ? (craft as unknown as CraftingItem) : undefined
    };
}

/** `Property` is the pre-`Effects` field: BC converts it while validating. */
const PARTIAL_CRAFT_KEYS = ["Name", "MemberName", "MemberNumber", "Description", "Effects", "Private", "Property"] as const;

/** Partial craft only: a full one makes BC re-apply its presets (type, colors, lock, layering) over the saved state. */
export function partialCraft(craft: Partial<CraftingItem>, crafter: { name: string; number: number }): CraftingPartialItem {
    const picked: Record<string, unknown> = {};
    for (const key of PARTIAL_CRAFT_KEYS) if (craft[key] != null) picked[key] = craft[key];
    return {
        ...picked,
        Name: craft.Name ?? "Crafted Item",
        Description: craft.Description ?? "",
        Private: craft.Private ?? false,
        Effects: { ...(craft.Effects ?? {}) },
        MemberNumber: craft.MemberNumber ?? crafter.number,
        MemberName: craft.MemberName ?? crafter.name
    } as CraftingPartialItem;
}

/** For an item saved without its own state: BC applies the craft's presets, as when it is first crafted. */
function presetCraft(craft: Partial<CraftingItem>, crafter: { name: string; number: number }): CraftingItem {
    return { Color: "Default", Lock: "", ItemProperty: null, TypeRecord: null, ...craft, ...partialCraft(craft, crafter), Partial: false } as CraftingItem;
}

/** Compares only what BC keeps of a craft on a worn item. */
export function sameCraft(a: CraftingPartialItem | null | undefined, b: CraftingPartialItem | null | undefined): boolean {
    if (!a || !b) return !a && !b;
    const key = (craft: CraftingPartialItem) => JSON.stringify([craft.Name ?? "", craft.Description ?? "", craft.MemberNumber ?? null, craft.Private ?? false]);
    return key(a) === key(b);
}

/** Saved tightness is absolute; clamped to what BC's tighten menu allows, since codes can come from anyone. */
function applySavedDifficulty(worn: Item, saved: number | undefined): void {
    if (typeof saved !== "number" || !Number.isFinite(saved)) return;
    const secure = (worn.Craft?.Effects as { Secure?: number } | undefined)?.Secure ?? 0;
    const max = SkillGetLevel(Player, "Bondage") + 4 + (worn.Asset.Difficulty || 0) + secure * 4;
    worn.Difficulty = Math.round(Math.max(TightenLoosenItemMinimumDifficulty, Math.min(max, saved)));
}

const RESTORED_LOCK_KEYS = [
    "LockMemberNumber", "Password", "Hint", "LockSet", "CombinationNumber", "RemoveTimer", "ShowTimer", "EnableRandomInput", "RemoveItem", "MemberNumberListKeys"
] as const;

function restoreSavedLock(target: Character, worn: Item, saved: ItemProperties): void {
    const lock = saved.LockedBy;
    if (!lock || worn.Property?.LockedBy) return;
    if (savedLockName(saved) === DIVINE_PADLOCK && acceptsDivinePadlock(target)) {
        // Through its own asset, so Divine Padlock sets its lock up; it writes the lock's properties itself.
        InventoryLock(target, worn, DIVINE_PADLOCK as AssetLockType, Player, false);
        return;
    }
    InventoryLock(target, worn, lock, Player, false);
    const property = worn.Property as Record<string, unknown> | undefined;
    if (!property) return;
    for (const key of RESTORED_LOCK_KEYS) {
        const value = saved[key];
        if (value != null && value !== "" && value !== 0) property[key] = value;
    }
}

function setPadlock(target: Character, worn: Item, saved: ItemProperties | undefined, padlock: PadlockChoice, skipLocks?: ReadonlySet<string>): void {
    if (padlock === "keep") {
        const lock = savedLockName(saved);
        if (saved && !(lock && skipLocks?.has(lock))) restoreSavedLock(target, worn, saved);
        return;
    }
    if (worn.Property) ValidationDeleteLock(worn.Property, false);
    if (padlock !== "none") lockWornItem(target, worn, padlock);
}

/** True when BC set every saved option (it logs and skips one it refuses). Old outfits store `Type` instead of `TypeRecord`. */
function setSavedOptions(target: Character, worn: Item, saved: ItemProperties): boolean {
    if (!worn.Asset.Archetype) return false;
    const legacyType = (saved as { Type?: unknown }).Type;
    const record = saved.TypeRecord ?? (typeof legacyType === "string" ? ExtendedItemTypeToRecord(worn.Asset, legacyType) : null);
    if (!record || Object.keys(record).length === 0) return false;
    try {
        ExtendedItemSetOptionByRecord(target, worn, record, { push: false, refresh: false, C_Source: null });
    } catch (error) {
        logger.warn(`Could not set the options of ${worn.Asset.Name}`, error);
        return false;
    }
    const current = worn.Property?.TypeRecord ?? {};
    return Object.entries(record).every(([key, value]) => current[key] === value);
}

/** Keys that would reach the object's prototype rather than a property of its own. */
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

type PropertyReader = { decompress(property: unknown, itemData: { asset: Asset }): ItemProperties };

/**
 * BC's own exports ("Export (BCX)", appearance bundles) compress some properties: per-layer ones (layer priorities,
 * moves, rotations...) become strings BC cannot read on a worn item. Read back with BC's own reader, which leaves
 * values that are already readable as they are. A property it cannot read is kept as saved.
 */
export function decompressProperties(asset: Asset, saved: ItemProperties | undefined): ItemProperties | undefined {
    if (!isPlainObject(saved) || typeof PropertyData === "undefined") return saved;
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(saved)) {
        if (UNSAFE_KEYS.has(key)) continue;
        const reader = Object.hasOwn(PropertyData, key) ? (PropertyData[key as keyof ItemProperties] as unknown as PropertyReader) : undefined;
        if (!reader || value == null) {
            result[key] = value;
            continue;
        }
        try {
            Object.assign(result, reader.decompress(value, { asset }));
        } catch (error) {
            logger.warn(`Could not read ${key} of ${asset.Name}`, error);
            result[key] = value;
        }
    }
    return result as ItemProperties;
}

/** Effects BC derived from the options win: older saves can hold the default option's effects. The lock is set after. */
export function restoreProperties(target: Character, worn: Item, saved: ItemProperties | undefined): void {
    if (!isPlainObject(saved)) return;
    const derived = setSavedOptions(target, worn, saved);
    for (const [key, value] of Object.entries(saved)) {
        if (UNSAFE_KEYS.has(key) || SKIPPED_PROPERTIES.has(key) || value == null || (derived && (key === "Effect" || key === "Type"))) continue;
        worn.Property ??= {};
        (worn.Property as Record<string, unknown>)[key] = key === "Effect" && Array.isArray(value) ? value.filter((effect) => effect !== "Lock") : value;
    }
}

function isLocked(target: Character, group: string): boolean {
    const item = InventoryGet(target, group as AssetGroupName);
    return !!item && InventoryItemHasEffect(item, "Lock");
}

export interface ApplyOptions {
    shouldApply?: (group: string) => boolean
    padlock?: PadlockChoice
    /** With "keep": lock types left off. */
    skipLocks?: ReadonlySet<string>
    /** Worn slots the outfit has nothing for, emptied anyway (restraints, collar, piercings). */
    takeOff?: ReadonlySet<string>
    /** "push" syncs the result with the server and the room; "preview" redraws without anyone's hooks. */
    refresh?: "push" | "local" | "preview"
}

/** Clothing, and add-on hair, eyes or body covering what the outfit brings, are emptied too when it has none; other restraints only change where it has one. Locks are checked by the caller. */
export function groupsToEmpty(worn: readonly Item[], items: readonly OutfitItem[], shouldApply: (group: string) => boolean, takeOff?: ReadonlySet<string>): Set<string> {
    const replaced = new Set(items.filter((item) => item?.Group && shouldApply(item.Group)).map((item) => item.Group));
    const inOutfit = new Set(items.map((item) => item?.Group));
    const brought = new Set(replaced);
    for (const item of worn) {
        const group = item.Asset?.Group;
        if (!group) continue;
        if ((isClothing(group) || coveredSlots(group.Name).some((name) => brought.has(name))) && shouldApply(group.Name)) replaced.add(group.Name);
        else if (takeOff?.has(group.Name) && !inOutfit.has(group.Name)) replaced.add(group.Name);
    }
    return replaced;
}

/** A craft BC can repair is repaired in place; one it cannot (unknown item...) is dropped, as BC does on a worn item. */
function validCraft(craft: CraftingPartialItem | CraftingItem | null, asset: Asset): CraftingPartialItem | CraftingItem | null {
    if (!craft) return null;
    const status = CraftingValidate(craft as CraftingItem, asset, false, false, (craft as CraftingItem).Partial !== false);
    return status === CraftingStatusType.CRITICAL_ERROR ? null : craft;
}

/**
 * BC's own checks on a worn item (colors, effects, locks, hidden groups, poses, opacity, craft, options), as every
 * client runs them on what it receives: what we send is then exactly what they keep. Options are fixed first without a
 * refresh, so BC's call finds nothing left to fix and never refreshes the character itself.
 * Not on mannequins: never sent, and BC judges locks against the wearer, so owner and lover locks would be dropped
 * from a member-less mannequin, then from the outfit the Studio saves from it.
 */
function sanitizeWorn(target: Character, worn: Item): void {
    ExtendedItemInit(target, worn, false, false);
    if (!isMannequin(target)) ValidationSanitizeProperties(target, worn);
}

function wearItem(target: Character, item: OutfitItem, padlock: PadlockChoice, skipLocks: ReadonlySet<string> | undefined, bondage: number, crafter: { name: string; number: number }): void {
    const asset = AssetGet(target.AssetFamily, item.Group as AssetGroupName, item.Name);
    if (!asset) return;
    // Copies: worn items get edited in place, the stored outfit must not change with them.
    const saved = decompressProperties(asset, item.Property ? structuredClone(item.Property) : undefined);
    const color = item.Color == null ? null : structuredClone(item.Color);
    const craft = validCraft(item.Craft ? (saved ? partialCraft(item.Craft, crafter) : presetCraft(item.Craft, crafter)) : null, asset);
    const worn = InventoryWear(target, item.Name, item.Group as AssetGroupName, color, bondage, Player.MemberNumber, craft, false);
    if (!worn) return;
    applySavedDifficulty(worn, item.Difficulty);
    restoreProperties(target, worn, saved);
    setPadlock(target, worn, saved, padlock, skipLocks);
    sanitizeWorn(target, worn);
}

/** Locked slots never change. All or nothing: if an item fails, the character is left as she was and nothing is sent. */
export function applyItems(target: Character, items: OutfitItem[], options: ApplyOptions = {}): void {
    const shouldApply = options.shouldApply ?? (() => true);
    const padlock = options.padlock ?? "keep";
    const before = target.Appearance;
    try {
        // An item the game does not know (add-on updated or not loaded) must not empty its slot: BC fills a missing hair or body with its default one.
        const known = items.filter((item) => item?.Name && item.Group && AssetGet(target.AssetFamily, item.Group as AssetGroupName, item.Name));
        const replaced = groupsToEmpty(target.Appearance, known, shouldApply, options.takeOff);
        target.Appearance = target.Appearance.filter((item) => {
            const group = item.Asset?.Group?.Name;
            return !group || !replaced.has(group) || isLocked(target, group);
        });

        const bondage = SkillGetLevel(Player, "Bondage");
        const crafter = { name: CharacterNickname(Player) ?? "", number: Player.MemberNumber ?? 0 };
        for (const item of known) {
            if (!shouldApply(item.Group) || isLocked(target, item.Group)) continue;
            wearItem(target, item, padlock, options.skipLocks, bondage, crafter);
        }
    } catch (error) {
        target.Appearance = before;
        try {
            refreshPreview(target);
        } catch {
            // Redrawing is a courtesy: the appearance itself is already back.
        }
        throw error;
    }
    refresh(target, options.refresh ?? "local");
}

/** Poses before the canvas: restraint layers depend on them. No hooks, nothing sent. */
export function refreshPreview(target: Character): void {
    CharacterLoadEffect(target);
    PoseRefresh(target);
    CharacterLoadCanvas(target);
}

function refresh(target: Character, mode: NonNullable<ApplyOptions["refresh"]>): void {
    if (mode === "preview") return refreshPreview(target);
    CharacterRefresh(target, mode === "push");
    if (mode === "push" && ServerPlayerIsInChatRoom()) ChatRoomCharacterUpdate(target);
}

const savedCategories = (item: Item) => item.Asset?.Group?.Category === "Appearance" || item.Asset?.Group?.Category === "Item";

/** Hair and body included, whoever the target is, so the outfit can give her whole look. */
export function captureItems(target: Character): OutfitItem[] {
    return target.Appearance.filter(savedCategories).map(serializeItem).filter((item): item is OutfitItem => item !== null);
}

/** The outfit's item where it applies, the worn one elsewhere; only slots the outfit covers or the player ticked. */
export function filteredItems(target: Character, source: OutfitItem[], toggled: ReadonlySet<string>, hairOnly: boolean, skipLocks?: ReadonlySet<string>): OutfitItem[] {
    const shouldApply = shouldApplyGroup(isOwnCharacter(target), toggled, hairOnly, blocksCosplay(target));
    const fromOutfit = new Map(source.filter((item) => item?.Group && item.Name).map((item) => [item.Group, item]));
    const worn = new Map<string, Item>(target.Appearance.map((item) => [item.Asset?.Group?.Name, item]));
    const groups = new Set([...fromOutfit.keys(), ...toggled]);
    return [...groups]
        .map((group) => (shouldApply(group) ? withoutLocks(fromOutfit.get(group) ?? null, skipLocks) : serializeItem(worn.get(group))))
        .filter((item): item is OutfitItem => item !== null);
}

function withoutLocks(item: OutfitItem | null, skipLocks: ReadonlySet<string> | undefined): OutfitItem | null {
    const lock = savedLockName(item?.Property);
    if (!item?.Property || !lock || !skipLocks?.has(lock)) return item;
    const property = stripLock(item.Property);
    return { ...item, Property: Object.keys(property).length ? property : undefined };
}

export function lockTypesOf(items: readonly OutfitItem[]): string[] {
    return [...new Set(items.map((item) => savedLockName(item?.Property)).filter((lock): lock is string => typeof lock === "string" && !!lock))].sort();
}

const canLock = (item: OutfitItem) => !!AssetGet(Player.AssetFamily, item.Group as AssetGroupName, item.Name)?.AllowLock;

export function withPadlockChoice(items: OutfitItem[], padlock: PadlockChoice): OutfitItem[] {
    if (padlock === "keep") return items;
    return items.map((item) => ({ ...item, Property: withPadlock(item.Property, padlock, canLock(item)) }));
}
