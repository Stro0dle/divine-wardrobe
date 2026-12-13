/** An item as outfits store it (same shape as BC's bundles). */
export interface OutfitItem {
    Name: string
    Group: string
    Color?: ItemColor
    Difficulty?: number
    Property?: ItemProperties
    Craft?: CraftingItem
}
