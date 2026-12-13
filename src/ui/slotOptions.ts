import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { t } from "@/i18n";
import { icon } from "@/sdk/ui/icons";
import { showModal } from "@/sdk/ui/modal";
import { el } from "@/sdk/ui/screen";
import { groupOf, isOwnCharacter, normalizeItem, sameCraft, sectionOf, type Section } from "@/outfits/apply";
import { session, togglesOf } from "@/outfits/session";
import type { OutfitItem } from "@/outfits/types";
import { previewToggles } from "./preview";

interface Slot {
    group: string
    label: string
    section: Section
    outfitItem: string | null
    wornItem: string | null
    /** Why nothing can change here, if so. */
    fixed: "locked" | "untouched" | null
}

type SlotState = "locked" | "fixed" | "keep" | "apply" | "remove";

const SECTIONS: readonly Section[] = ["restraints", "clothing", "cosplay", "hair", "body"];

/** Body slots are opt-in (in `toggled` = take the outfit's); every other section is opt-out (in `toggled` = keep mine). */
const optIn = (section: Section) => section === "body";

/** Key order and empty colors differ between sources: compare normalized copies. */
function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (!value || typeof value !== "object") return value;
    const entries = Object.entries(value).filter(([, entry]) => entry !== undefined).sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.map(([key, entry]) => [key, canonical(entry)]));
}

function normalizedColor(color: unknown): unknown {
    if (color == null || color === "" || String(color).toLowerCase() === "default") return "Default";
    return Array.isArray(color) ? color.map((part) => (part == null || part === "" ? "Default" : part)) : color;
}

const same = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

function identical(saved: OutfitItem | undefined, worn: Item | undefined): boolean {
    if (!saved || !worn || saved.Name !== worn.Asset.Name) return false;
    return same(normalizedColor(saved.Color), normalizedColor(worn.Color)) && same(saved.Property ?? null, worn.Property ?? null) && sameCraft(saved.Craft, worn.Craft);
}

const itemLabel = (item: OutfitItem, family: IAssetFamily) =>
    item.Craft?.Name || AssetGet(family, item.Group as AssetGroupName, item.Name)?.Description || item.Name;

const wornLabel = (item: Item) => item.Craft?.Name || item.Asset.Description || item.Asset.Name;

/** Restraints: only those the outfit has. Appearance: what the outfit or the wearer fills; on someone else, clothing only. */
function listed(group: string, own: boolean): boolean {
    const asset = groupOf(group);
    if (asset?.Category === "Item") return true;
    return asset?.Category === "Appearance" && (own || !!asset.Clothing);
}

function slotsOf(target: Character, items: OutfitItem[]): Slot[] {
    const own = isOwnCharacter(target);
    const saved = new Map(items.filter((item) => item?.Group && item.Name && listed(item.Group, own)).map((item) => [item.Group, item]));
    const wornGroups = target.Appearance.filter((item) => item.Asset.Group.Category === "Appearance" && listed(item.Asset.Group.Name, own)).map((item) => item.Asset.Group.Name);
    return [...new Set([...saved.keys(), ...wornGroups])]
        .map((group) => ({ group, outfitItem: saved.get(group), wornItem: InventoryGet(target, group as AssetGroupName) ?? undefined }))
        .filter(({ outfitItem, wornItem }) => !identical(outfitItem, wornItem))
        .map(({ group, outfitItem, wornItem }) => {
            const section = sectionOf(group);
            const locked = !!wornItem && InventoryItemHasEffect(wornItem, "Lock");
            return {
                group,
                label: groupOf(group)?.Description ?? group,
                section,
                outfitItem: outfitItem ? itemLabel(outfitItem, target.AssetFamily) : null,
                wornItem: wornItem ? wornLabel(wornItem) : null,
                fixed: locked ? "locked" : !outfitItem && section !== "clothing" ? "untouched" : null
            } satisfies Slot;
        })
        .sort((a, b) => a.label.localeCompare(b.label));
}

interface Choices {
    kept: (slot: Slot) => boolean
    setKept: (slot: Slot, keep: boolean) => void
    repaints: (() => void)[]
    repaint: () => void
}

/** Per outfit and for the session: which of its items reach `target`. Resolves true on Done. */
export function openSlotOptions(target: Character, outfitName: string, rawItems: Record<string, unknown>[]): Promise<boolean> {
    const toggled = new Set(togglesOf(outfitName));
    const slots = slotsOf(target, rawItems.map(normalizeItem));
    const repaints: (() => void)[] = [];
    const choices: Choices = {
        kept: (slot) => (optIn(slot.section) ? !toggled.has(slot.group) : toggled.has(slot.group)),
        setKept: (slot, keep) => {
            if (optIn(slot.section) !== keep) toggled.add(slot.group);
            else toggled.delete(slot.group);
        },
        repaints,
        repaint: () => repaints.forEach((paint) => paint())
    };

    const sections = SECTIONS.map((section) => ({ section, members: slots.filter((slot) => slot.section === section) })).filter(({ members }) => members.length > 0);
    const body: (string | Node)[] = [t("options.intro", { target: CharacterNickname(target) })];
    if (sections.length === 0) body.push(el("p", "dw-empty", t("options.nothing")));
    else body.push(tabs(sections, choices), legend());
    choices.repaint();
    previewToggles(outfitName, toggled);

    return new Promise((resolve) => {
        const close = (done: boolean) => {
            previewToggles(outfitName, null);
            resolve(done);
        };
        showModal({
            title: t("options.title", { name: outfitName }),
            className: "dw-modal-overlay--beside",
            body,
            buttons: [
                { text: t("options.reset"), variant: "secondary", validate: () => (toggled.clear(), choices.repaint(), false) },
                { text: t("common.cancel"), variant: "secondary", onClick: () => close(false) },
                {
                    text: t("common.done"),
                    onClick: () => {
                        if (toggled.size) session.toggles.set(outfitName, toggled);
                        else session.toggles.delete(outfitName);
                        close(true);
                    }
                }
            ],
            onDismiss: () => close(false)
        });
    });
}

function tabs(sections: { section: Section; members: Slot[] }[], choices: Choices): HTMLElement {
    const root = el("div", "dw-slots");
    const bar = el("div", "dw-seg dw-slots__tabs");
    bar.setAttribute("role", "tablist");
    const panels = sections.map(({ section, members }) => sectionBlock(section, members, choices));
    const buttons = sections.map(({ section, members }, index) => {
        const button = el("button", "dw-seg__opt", `${t(`options.sections.${section}`)} (${members.length})`);
        button.type = "button";
        button.setAttribute("role", "tab");
        button.addEventListener("click", () => select(index));
        return button;
    });
    const select = (index: number) => {
        buttons.forEach((button, i) => button.setAttribute("aria-checked", String(i === index)));
        panels.forEach((panel, i) => (panel.hidden = i !== index));
    };
    bar.append(...buttons);
    root.append(bar, ...panels);
    select(0);
    return root;
}

function legend(): HTMLElement {
    const root = el("div", "dw-legend");
    const kept = el("span", "dw-tick dw-tick--on");
    kept.append(icon(faCheck));
    const swatches = { keep: kept, apply: el("span", "dw-legend__swatch dw-slot--apply"), remove: el("span", "dw-legend__swatch dw-slot--remove") };
    for (const [state, swatch] of Object.entries(swatches)) {
        const item = el("span", "dw-legend__item");
        item.append(swatch, document.createTextNode(t(`options.legend_${state}`)));
        root.append(item);
    }
    return root;
}

function sectionBlock(section: Section, slots: Slot[], choices: Choices): HTMLElement {
    const block = el("div", "dw-slots__section");
    block.setAttribute("role", "tabpanel");
    const head = el("div", "dw-slots__head");
    const editable = slots.filter((slot) => !slot.fixed);
    const keepAll = el("input", "dw-check");
    keepAll.type = "checkbox";
    keepAll.title = t("options.keep_all");
    keepAll.addEventListener("change", () => {
        editable.forEach((slot) => choices.setKept(slot, keepAll.checked));
        choices.repaint();
    });
    head.append(el("span", "dw-slots__title", t(`options.hints.${section}`)));
    if (editable.length) head.append(el("span", "dw-slots__count", t("options.keep_all")), keepAll);
    block.append(head);

    choices.repaints.push(() => {
        const count = editable.filter(choices.kept).length;
        keepAll.checked = editable.length > 0 && count === editable.length;
        keepAll.indeterminate = count > 0 && count < editable.length;
    });
    for (const slot of slots) block.append(slotRow(slot, choices));
    return block;
}

function slotState(slot: Slot, keep: boolean): SlotState {
    if (slot.fixed === "locked") return "locked";
    if (slot.fixed) return "fixed";
    if (keep) return "keep";
    return slot.outfitItem ? "apply" : "remove";
}

function slotRow(slot: Slot, choices: Choices): HTMLElement {
    const row = el("button", "dw-slot");
    row.type = "button";
    const tick = el("span", "dw-tick");
    tick.append(icon(faCheck));
    row.append(tick, el("span", "dw-slot__name", slot.label), el("span", "dw-slot__item", slot.outfitItem ?? slot.wornItem ?? ""));
    row.disabled = !!slot.fixed;
    row.addEventListener("click", () => {
        choices.setKept(slot, !choices.kept(slot));
        choices.repaint();
    });
    choices.repaints.push(() => {
        const state = slotState(slot, choices.kept(slot));
        row.className = `dw-slot dw-slot--${state === "locked" ? "fixed" : state}`;
        row.title = [slot.outfitItem && t("options.outfit_has", { item: slot.outfitItem }), slot.wornItem && t("options.wearing", { item: slot.wornItem }), t(`options.state_${state}`)]
            .filter(Boolean)
            .join("\n");
    });
    return row;
}
