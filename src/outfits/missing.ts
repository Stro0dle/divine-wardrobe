import { captureItems, decompressProperties, groupOf, sectionOf } from "./apply";
import { modSlotOf } from "./modSlots";
import type { OutfitItem } from "./types";

/** Items this game cannot find: their add-on is not loaded, or no longer has them. Kept when saving, so they come back with it. */
export function unknownItems(items: readonly OutfitItem[], family: IAssetFamily): OutfitItem[] {
    return items.filter((item) => item?.Name && item.Group && !AssetGet(family, item.Group as AssetGroupName, item.Name));
}

/** A slot nothing knows is not taken for a body one, though `sectionOf` sorts it there. */
const isBodySlot = (name: string) => sectionOf(name) === "body" && !!(groupOf(name) || modSlotOf(name));

/** What wearing leaves out because the game cannot find it; slots that would not have changed anyway do not count. */
export function missingWhenWorn(items: readonly OutfitItem[], family: IAssetFamily, own: boolean, toggled: ReadonlySet<string>, shouldApply: (group: string) => boolean): OutfitItem[] {
    return unknownItems(items, family).filter(({ Group }) => {
        if (isBodySlot(Group)) return own && toggled.has(Group);
        if (!own && sectionOf(Group) === "hair") return false;
        return shouldApply(Group);
    });
}

/** A code's items as a save would store them, unknown ones as they came. Body slots only when asked. Null when the game knows none. */
export function importedItems(items: readonly OutfitItem[], withBody: boolean, temp: Character): { items: OutfitItem[]; missing: number } | null {
    const wanted = items.filter((item) => withBody || !isBodySlot(item.Group));
    temp.Appearance = wanted.flatMap((item) => {
        const asset = AssetGet(temp.AssetFamily, item.Group as AssetGroupName, item.Name);
        return asset ? [{ Asset: asset, Color: item.Color ?? "Default", Property: decompressProperties(asset, item.Property) ?? {}, Craft: item.Craft } as Item] : [];
    });
    const known = captureItems(temp);
    if (known.length === 0) return null;
    const missing = unknownItems(wanted, temp.AssetFamily);
    return { items: [...known, ...missing], missing: missing.length };
}
