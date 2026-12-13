import { t } from "@/i18n";
import { logger } from "@/sdk/log";
import { toasts } from "@/sdk/ui/toasts";
import { asCurrent, equipped, STAGE, studio, studioChanged, withFreeHands } from "./state";

type ScreenFunction = () => void;

const globalFunction = (name: string) => (window as unknown as Record<string, unknown>)[name] as ScreenFunction | undefined;

/** The lock's name while editing its settings. */
function lockName(): string | null {
    if (DialogFocusItem?.Asset) return DialogFocusItem.Asset.Name;
    return studio.extendedItem?.Property?.LockedBy ?? null;
}

function functionName(kind: "Load" | "Draw" | "Click" | "Exit"): string | null {
    if (studio.editingLock) {
        const lock = lockName();
        return lock ? `InventoryItemMisc${lock}${kind}` : null;
    }
    const item = studio.extendedItem;
    return item ? `Inventory${item.Asset.Group.Name}${item.Asset.Name}${kind}` : null;
}

function call(kind: "Load" | "Draw" | "Click" | "Exit"): void {
    const name = functionName(kind);
    const handler = name ? globalFunction(name) : undefined;
    if (handler) handler();
    else if (kind !== "Exit") logger.warn(`Studio: ${name ?? kind} not found`);
}

function enter(item: Item, focus: Item, group: AssetGroup | null, lock: boolean): void {
    const dummy = studio.dummy!;
    studio.mode = "extended";
    studio.extendedItem = item;
    studio.editingLock = lock;
    DialogFocusSourceItem = lock ? item : null;
    DialogFocusItem = focus;
    dummy.FocusGroup = group as Character["FocusGroup"];
    withFreeHands(() => {
        ExtendedItemInit(dummy, focus, false, false);
        call("Load");
    });
}

export function openProperties(): void {
    const item = equipped();
    if (!item?.Asset.Archetype) return;
    enter(item, item, studio.group, false);
}

export const isDogsLock = (item: Item) => (item.Property as Record<string, unknown> | undefined)?.Name === "DeviousPadlock";

export function lockHasSettings(item: Item | null): boolean {
    const lock = item?.Property?.LockedBy;
    if (!item || !lock || isDogsLock(item)) return false;
    return !!AssetGet(Player.AssetFamily, "ItemMisc", lock)?.Archetype;
}

export function editLock(): void {
    const item = equipped();
    const lock = item?.Property?.LockedBy;
    if (!item || !lock || !lockHasSettings(item)) return;
    if (!globalFunction(`InventoryItemMisc${lock}Load`)) {
        toasts.error({ message: t("studio.lock_unsupported") });
        return;
    }
    const asset = AssetGet(Player.AssetFamily, "ItemMisc", lock)!;
    // Shares the item's Property, so the lock screen edits it in place.
    const focus = { Asset: asset, Property: item.Property, Color: "Default" } as unknown as Item;
    enter(item, focus, AssetGroupGet(Player.AssetFamily, "ItemMisc"), true);
}

export function drawExtended(): void {
    const dummy = studio.dummy;
    if (!dummy) return;
    asCurrent(() => {
        dummy.MustDraw = true;
        CharacterAppearanceSetHeightModifiers(dummy);
        DrawCharacter(dummy, STAGE.x, STAGE.y, STAGE.zoom, true);
        if (DialogMenuMode === "tighten") return drawTighten();
        call("Draw");
        DrawButton(1885, 25, 90, 90, "", "White", "Icons/Exit.png", t("common.back"));
    });
}

function drawTighten(): void {
    if (DialogTightenLoosenItem) TightenLoosenItemDraw(DialogTightenLoosenItem);
    else exitExtended();
}

export function clickExtended(): void {
    if (!studio.dummy) return;
    asCurrent(() => {
        if (DialogMenuMode !== "tighten") return call("Click");
        if (DialogTightenLoosenItem) TightenLoosenItemClick(studio.dummy!, DialogTightenLoosenItem);
        if (DialogTightenLoosenItem) return;
        if (DialogFocusItem) DialogMenuMode = "extended";
        else exitExtended();
    });
}

/** BC's back button: from tightening to the item menu, from a sub-screen to its parent, else out. */
export function leaveFocusItem(): void {
    if (DialogTightenLoosenItem) {
        TightenLoosenItemExit();
        if (DialogFocusItem) DialogMenuMode = "extended";
        else exitExtended();
        return;
    }
    if (DialogFocusItem) {
        ExtendedItemExit();
        if (DialogFocusItem) return;
    }
    exitExtended();
}

/** BC's extended screens leave dialog widgets behind; ours stay. */
function removeDialogLeftovers(): void {
    const ours = (element: Element) => !!element.closest("#dw-studio-grid");
    for (const element of document.querySelectorAll(".dialog-root, [id^='dialog-'], [class*='dialog-'], .HideOnScreen")) {
        if (!ours(element)) element.remove();
    }
}

export function exitExtended(): void {
    if (studio.mode !== "extended") return;
    if (DialogFocusItem && studio.extendedItem) call("Exit");
    DialogFocusItem = null;
    DialogFocusSourceItem = null;
    ExtendedItemSubscreen = null;
    removeDialogLeftovers();
    DialogMenuMode = null;
    studio.mode = "items";
    studio.extendedItem = null;
    studio.editingLock = false;
    studioChanged();
}
