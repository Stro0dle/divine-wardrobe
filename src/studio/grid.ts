import { t } from "@/i18n";
import { sameCraft } from "@/outfits/apply";
import { toasts } from "@/sdk/ui/toasts";
import { editLock, lockHasSettings } from "./extended";
import { equipped, studio, studioChanged } from "./state";

interface Entry {
    asset: Asset
    craft: CraftingItem | null
    blocked: boolean
    permissionBlocked: boolean
}

/** Only these prerequisites (plus poses) are checked: the Studio builds outfits freely otherwise. */
const ENFORCED = new Set(["HasBreasts", "HasFlatChest", "HasVagina", "HasPenis", "OnBed", "NotSuspended", "NotLifted", "NotMounted", "NotKneeling", "DisplayFrame"]);

function enforcedPrerequisites(asset: Asset): AssetPrerequisite[] {
    const prerequisites = (asset.Prerequisite ?? []) as readonly AssetPrerequisite[];
    return prerequisites.filter((name) => ENFORCED.has(name) || name.slice(3) in PoseRecord);
}

const canWear = (asset: Asset) => InventoryAllow(studio.dummy!, asset, enforcedPrerequisites(asset), false);

function craftedEntries(group: AssetGroup): Entry[] {
    return (Player.Crafting ?? []).flatMap((craft) => {
        if (!craft || craft.Disabled) return [];
        const assets = (CraftingAssets[craft.Item] ?? []).filter((asset) => asset.Group.Name === group.Name);
        return assets
            .filter((asset) => DialogCanUseCraftedItem(studio.dummy!, craft, asset))
            .map((asset) => ({ asset, craft, blocked: !canWear(asset), permissionBlocked: false }));
    });
}

let vanilla: Set<string> | null = null;

const isVanilla = (asset: Asset) => {
    vanilla ??= new Set(AssetFemale3DCG.flatMap((group) => group.Asset.map((def) => `${group.Group}/${typeof def === "string" ? def : def.Name}`)));
    return vanilla.has(`${asset.Group.Name}/${asset.Name}`);
};

/** Mod assets (echo-clothing-ext, SCE...) are never in the inventory: as their library does, free ones or copies of owned ones count. */
const isOwned = (asset: Asset) =>
    InventoryAvailable(Player, asset.Name, asset.Group.Name) ||
    (!isVanilla(asset) && (asset.Value >= 0 || InventoryAvailable(Player, asset.Name, asset.DynamicGroupName)));

function plainEntries(group: AssetGroup): Entry[] {
    return Asset.filter((asset) => asset.Group.Name === group.Name && isOwned(asset)).map((asset) => ({
        asset,
        craft: null,
        blocked: !canWear(asset),
        permissionBlocked: InventoryIsPermissionBlocked(studio.dummy!, asset.Name, asset.Group.Name, null)
    }));
}

/** One entry stands for the worn item: the matching craft, else the plain asset. */
function wornEntry(entries: Entry[], worn: Item | null): Entry | null {
    if (!worn) return null;
    const sameAsset = entries.filter((entry) => entry.asset.Name === worn.Asset.Name);
    return sameAsset.find((entry) => worn.Craft && entry.craft && sameCraft(entry.craft, worn.Craft)) ?? sameAsset.find((entry) => !entry.craft) ?? null;
}

/** BC's dialog order: worn, favourites and crafts, usable, favourite unusable, unusable, blocked. */
function sortKey(entry: Entry, worn: Entry | null): string {
    const name = `${entry.asset.Description || entry.asset.Name}${entry.craft?.Name ?? ""}`;
    const favourite = InventoryIsFavorite(Player, entry.asset.Name, entry.asset.Group.Name);
    if (entry === worn) return `2${name}`;
    if (entry.blocked || entry.permissionBlocked) return `${favourite ? "8" : entry.permissionBlocked ? "99" : "9"}${name}`;
    return `${entry.craft || favourite ? "5" : "6"}${name}`;
}

/** BC's craft tooltip reads `Effects` without a null check. */
function wornButtonData(worn: Item): Item {
    if (!worn.Craft || worn.Craft.Effects != null) return worn;
    return { ...worn, Craft: { ...worn.Craft, Effects: {} } } as Item;
}

function disabledReason(entry: Entry): string {
    if (entry.permissionBlocked) return t("studio.blocked_permission");
    return InventoryDisallow(studio.dummy!, entry.asset, entry.asset.Prerequisite) ?? t("studio.blocked_prerequisite");
}

function itemButton(grid: HTMLElement, entry: Entry, index: number, worn: Item | null, isWorn: boolean): void {
    const blocked = entry.blocked || entry.permissionBlocked;
    const data = isWorn && worn ? wornButtonData(worn) : ({ Asset: entry.asset, Craft: entry.craft } as unknown as Item);
    const button = ElementButton.CreateForAsset(
        `dw-studio-item-${index}`,
        data,
        studio.dummy,
        () => wearEntry(entry),
        { clickDisabled: () => toasts.warning({ message: disabledReason(entry) }) },
        { button: { parent: grid, classList: ["dialog-grid-button"], attributes: { "aria-checked": String(isWorn) } } }
    );
    if (blocked) button.setAttribute("aria-disabled", "true");
}

let gridView = "";

/** Empties the grid; the returned function scrolls back to where it was if the same list is shown again. */
function clearGrid(grid: HTMLElement, view: string): () => void {
    const top = view === gridView ? grid.scrollTop : 0;
    gridView = view;
    grid.replaceChildren();
    return () => grid.scrollTo({ top });
}

export function fillItems(grid: HTMLElement): void {
    const group = studio.group;
    const restoreScroll = clearGrid(grid, `items|${group ?? ""}`);
    if (!group || !studio.dummy) return;
    const entries = [...craftedEntries(group), ...plainEntries(group)];
    const worn = equipped();
    const wornOne = wornEntry(entries, worn);
    const keyed = entries.map((entry) => ({ entry, key: sortKey(entry, wornOne) }));
    keyed.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true, sensitivity: "base" }));
    keyed.forEach(({ entry }, index) => itemButton(grid, entry, index, worn, entry === wornOne));
    restoreScroll();
}

function textButton(grid: HTMLElement, id: string, label: string, onClick: () => void): void {
    ElementButton.Create(id, onClick, { label, labelPosition: "center" }, { button: { parent: grid, classList: ["dialog-grid-button"] } });
}

export function fillLocks(grid: HTMLElement): void {
    const restoreScroll = clearGrid(grid, `locks|${studio.group ?? ""}`);
    const item = equipped();
    if (!item || !studio.dummy) return;
    textButton(grid, "dw-studio-locks-back", t("common.back"), () => showItems());
    if (lockHasSettings(item)) textButton(grid, "dw-studio-lock-settings", t("studio.lock_settings"), () => editLock());
    if (InventoryItemHasEffect(item, "Lock", true)) textButton(grid, "dw-studio-unlock", t("studio.remove_lock"), () => removeLock());
    const locks = Asset.filter((asset) => asset.Group.Name === "ItemMisc" && asset.IsLock && InventoryAvailable(Player, asset.Name, asset.Group.Name));
    locks.forEach((lock, index) => {
        const worn = item.Property?.LockedBy === lock.Name;
        ElementButton.CreateForAsset(`dw-studio-lock-${index}`, { Asset: lock, Craft: null } as unknown as Item, studio.dummy, () => applyLock(lock), null, {
            button: { parent: grid, classList: ["dialog-grid-button"], attributes: { "aria-checked": String(worn) } }
        });
    });
    restoreScroll();
}

function showItems(): void {
    studio.mode = "items";
    DialogFocusSourceItem = null;
    DialogFocusItem = null;
    studioChanged();
}

function wearEntry(entry: Entry): void {
    const dummy = studio.dummy;
    const group = studio.group;
    if (!dummy || !group) return;
    InventoryWear(dummy, entry.asset.Name, group.Name, null, null, Player.MemberNumber, entry.craft, true);
    const layers = equipped()?.Asset.Layer.length ?? 1;
    studio.refreshFrames = 5 + Math.max(0, layers - 1) * 2;
    studioChanged();
}

export function removeItem(): void {
    if (!studio.dummy || !studio.group) return;
    InventoryRemove(studio.dummy, studio.group.Name);
    studio.refreshFrames = 5;
    studioChanged();
}

function applyLock(lock: Asset): void {
    const item = equipped();
    if (!item || !studio.dummy) return;
    InventoryLock(studio.dummy, item, lock.Name as AssetLockType, Player, false);
    CharacterRefresh(studio.dummy, false);
    showItems();
}

export function removeLock(): void {
    const item = equipped();
    if (!item || !studio.dummy) return;
    InventoryUnlock(studio.dummy, item, false);
    CharacterRefresh(studio.dummy, false);
    showItems();
}
