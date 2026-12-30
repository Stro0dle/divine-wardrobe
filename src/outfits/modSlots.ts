import type { Section } from "./apply";

/** Slots of echo-clothing-ext (复制身体区域.js, 身体区域.js) and SCE (SLOTS), so outfits still sort them when the add-on is not loaded. */
export interface ModSlot {
    mod: string
    /** Its name in that add-on, shown when it is not loaded. Copies without one: the copied slot's name, then " 2". */
    label?: string
    source?: string
    section?: Section
}

const ECHO = "echo-clothing-ext";
const SCE = "SCE";

const echoCopy = (source: string, label: string): ModSlot => ({ mod: ECHO, source, label: `🍔${label}` });
const echoOwn = (section: Section, label: string): ModSlot => ({ mod: ECHO, section, label: `🍔${label}` });

const ECHO_SLOTS: Record<string, ModSlot> = {
    "Cloth_笨笨蛋Luzi": echoCopy("Cloth", "Cloth 2"),
    "Cloth_笨笨笨蛋Luzi2": echoCopy("Cloth", "Cloth 3"),
    "ClothLower_笨笨蛋Luzi": echoCopy("ClothLower", "Bottom 2"),
    "ClothLower_笨笨笨蛋Luzi2": echoCopy("ClothLower", "Bottom 3"),
    "Bra_笨笨蛋Luzi": echoCopy("Bra", "Bra 2"),
    "Panties_笨笨蛋Luzi": echoCopy("Panties", "Panties 2"),
    "Suit_笨笨蛋Luzi": echoCopy("Suit", "Suit Upper 2"),
    "SuitLower_笨笨蛋Luzi": echoCopy("SuitLower", "Suit Lower 2"),
    "ClothAccessory_笨笨蛋Luzi": echoCopy("ClothAccessory", "Cloth Accessory 2"),
    "ClothAccessory_笨笨笨蛋Luzi2": echoCopy("ClothAccessory", "Cloth Accessory 3"),
    "Necklace_笨笨蛋Luzi": echoCopy("Necklace", "Necklace 2"),
    "Luzi_Jewelry_0": echoCopy("Jewelry", "Jewelry 1"),
    "Shoes_笨笨蛋Luzi": echoCopy("Shoes", "Shoes 2"),
    "Hat_笨笨蛋Luzi": echoCopy("Hat", "Hat 2"),
    "HairAccessory3_笨笨蛋Luzi": echoCopy("HairAccessory3", "Hair Accessory +1"),
    "Luzi_HairAccessory3_1": echoCopy("HairAccessory3", "Hair Accessory +2"),
    "Luzi_HairAccessory3_2": echoCopy("HairAccessory3", "Hair Accessory +3"),
    "Gloves_笨笨蛋Luzi": echoCopy("Gloves", "Gloves 2"),
    "Mask_笨笨蛋Luzi": echoCopy("Mask", "Mask 2"),
    "Wings_笨笨蛋Luzi": echoCopy("Wings", "Wings 2"),
    "Luzi_TailStraps_0": echoCopy("TailStraps", "Tail 2"),
    "BodyMarkings2_Luzi": echoCopy("BodyMarkings", "Body Markings 2"),
    "新前发_Luzi_stack": echoCopy("新前发_Luzi", "Front Hair (Stack)"),
    "新后发_Luzi_stack": echoCopy("新后发_Luzi", "Back Hair (Stack)"),

    "新前发_Luzi": echoOwn("hair", "Front Hair (Over)"),
    "新后发_Luzi": echoOwn("hair", "Back Hair (Over)"),
    "额外头发_Luzi": echoOwn("hair", "Extra hair"),
    "左眼_Luzi": echoOwn("body", "Left Eye (Over)"),
    "右眼_Luzi": echoOwn("body", "Right Eye (Over)"),
    "动物身体_Luzi": echoOwn("body", "Alter Body"),
    "外观工具": echoOwn("body", "Appearance Tool"),
    "Liquid2_Luzi": echoOwn("cosplay", "Liquid"),
    "身体痕迹_Luzi": echoOwn("cosplay", "Whip Marks"),
    "额外身高_Luzi": echoOwn("cosplay", "Height Adjustment"),
    "长袖子_Luzi": echoOwn("clothing", "Long Sleeves")
};

/** SCE labels each slot as the copied group's name, then " 2". */
const SCE_SOURCES = [
    "Cloth", "ClothOuter", "ClothLower", "ClothAccessory", "Suit", "SuitLower", "Bra", "Panties",
    "Socks", "Shoes", "Gloves", "Hat", "Necklace", "BodyMarkings"
];
const SCE_SLOTS: Record<string, ModSlot> = Object.fromEntries(
    SCE_SOURCES.map((source) => [source === "BodyMarkings" ? "BodyMarkings2_SCE" : `${source}_SCE`, { mod: SCE, source }])
);

const MOD_SLOTS: Record<string, ModSlot> = { ...ECHO_SLOTS, ...SCE_SLOTS };

export const modSlotOf = (name: string): ModSlot | undefined => (Object.hasOwn(MOD_SLOTS, name) ? MOD_SLOTS[name] : undefined);

/** echo-clothing-ext slots drawn instead of (or over) the game's own: left on, they hide what an outfit puts there. */
const COVERS: Record<string, readonly string[]> = {
    "新前发_Luzi": ["HairFront"],
    "新后发_Luzi": ["HairBack"],
    "额外头发_Luzi": ["HairFront", "HairBack"],
    "右眼_Luzi": ["Eyes"],
    "左眼_Luzi": ["Eyes2"],
    "动物身体_Luzi": ["BodyUpper", "BodyLower"]
};

/** The slots `name` covers; a copy ("_stack") covers the slot it copies too. */
export function coveredSlots(name: string): readonly string[] {
    if (Object.hasOwn(COVERS, name)) return COVERS[name];
    const source = modSlotOf(name)?.source;
    return source && Object.hasOwn(COVERS, source) ? [source, ...COVERS[source]] : [];
}

/** Section of an add-on's slot, without needing the add-on loaded. */
export function modSection(name: string, sectionOf: (name: string) => Section): Section | undefined {
    const slot = modSlotOf(name);
    return slot && (slot.section ?? (slot.source ? sectionOf(slot.source) : undefined));
}
