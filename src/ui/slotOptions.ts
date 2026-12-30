import { faArrowLeft, faCheck } from "@fortawesome/free-solid-svg-icons";
import { t } from "@/i18n";
import { icon } from "@/sdk/ui/icons";
import { showModal } from "@/sdk/ui/modal";
import { el } from "@/sdk/ui/screen";
import { blocksCosplay, groupOf, isOwnCharacter, lockTypesOf, normalizeItem, sameCraft, sectionOf, type Section } from "@/outfits/apply";
import { coveredSlots, modSlotOf } from "@/outfits/modSlots";
import { padlockSession, savedLockName } from "@/outfits/padlocks";
import { lockSkipsOf, session, takeOffOf, togglesOf } from "@/outfits/session";
import type { OutfitItem } from "@/outfits/types";
import { padlockName } from "./padlockDialog";
import { previewToggles } from "./preview";

interface Slot {
    group: string
    label: string
    section: Section
    outfitItem: string | null
    wornItem: string | null
    /** A worn restraint, collar or piercing the outfit has nothing for: kept, unless taken off. */
    extra: boolean
    /** Why nothing can change here, if so. "missing": a clothing add-on's slot, that add-on not loaded. */
    fixed: "locked" | "untouched" | "missing" | null
    mod?: string
}

type SlotState = "locked" | "missing" | "fixed" | "keep" | "apply" | "remove";

/** Same order as the categories of BCX's import screen. */
const SECTIONS: readonly Section[] = ["clothing", "cosplay", "hair", "body", "restraints", "collar", "piercings"];
/** What can reach someone else. */
const OTHERS_SECTIONS = new Set<Section>(["clothing", "cosplay", "restraints", "collar", "piercings"]);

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
    if (!Array.isArray(color)) return color;
    const parts = color.map((part) => normalizedColor(part));
    // BC bundles an array of identical colors as that single color.
    if (parts.length === 0) return "Default";
    return parts.every((part) => part === parts[0]) ? parts[0] : parts;
}

const propertyOf = (property: unknown) => (property && typeof property === "object" && Object.keys(canonical(property) as object).length ? property : null);

const same = (a: unknown, b: unknown) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));

function identical(saved: OutfitItem | undefined, worn: Item | undefined): boolean {
    if (!saved || !worn || saved.Name !== worn.Asset.Name) return false;
    return same(normalizedColor(saved.Color), normalizedColor(worn.Color)) && same(propertyOf(saved.Property), propertyOf(worn.Property)) && sameCraft(saved.Craft, worn.Craft);
}

const itemLabel = (item: OutfitItem, family: IAssetFamily) =>
    item.Craft?.Name || AssetGet(family, item.Group as AssetGroupName, item.Name)?.Description || item.Name;

const wornLabel = (item: Item) => item.Craft?.Name || item.Asset.Description || item.Asset.Name;

/** The slot an add-on's slot copies: from its table, else from BC's group ("Cloth_X" drawn as "Cloth"). */
function copiedSlot(group: string): string | undefined {
    const known = modSlotOf(group)?.source;
    if (known) return known;
    const dynamic = groupOf(group)?.DynamicGroupName;
    return dynamic && dynamic !== group && groupOf(dynamic) ? dynamic : undefined;
}

/** BC's name for the slot; when its add-on is not loaded, the add-on's own, or the copied slot's name then " 2" (as SCE does). */
function slotLabel(group: string): string {
    const loaded = groupOf(group)?.Description;
    if (loaded) return loaded;
    const mod = modSlotOf(group);
    if (mod?.label) return mod.label;
    return mod?.source ? `${slotLabel(mod.source)} 2` : group;
}

/** Alphabetical, a leading "🍔" (echo-clothing-ext) ignored; an add-on's copies ("Cloth 2"...) right after the slot they copy. */
function sortKey(group: string): [string, string] {
    const bare = slotLabel(group).replace(/^[^\p{L}\p{N}]+/u, "");
    const source = copiedSlot(group);
    return source ? [sortKey(source)[0], bare] : [bare, ""];
}

/** What the outfit or the wearer fills; on someone else, no hair or body, and cosplay only if she allows it. */
function listed(target: Character, group: string, own: boolean): boolean {
    const asset = groupOf(group);
    if (!asset) {
        // A clothing add-on's slot of the outfit while that add-on is not loaded: shown, as one that cannot change.
        const mod = modSlotOf(group);
        if (!mod) return false;
        const section = sectionOf(group);
        if (section === "cosplay" && blocksCosplay(target)) return false;
        return own || section === "clothing" || !!groupOf(mod.source ?? "")?.Clothing;
    }
    if (asset.Category === "Item") return true;
    if (asset.BodyCosplay && blocksCosplay(target)) return false;
    return asset.Category === "Appearance" && (own || !!asset.Clothing);
}

function slotsOf(target: Character, items: OutfitItem[]): Slot[] {
    const own = isOwnCharacter(target);
    const saved = new Map(items.filter((item) => item?.Group && item.Name && listed(target, item.Group, own)).map((item) => [item.Group, item]));
    const inOutfit = new Set(items.map((item) => item?.Group));
    const wornGroups = target.Appearance.filter((item) => listed(target, item.Asset.Group.Name, own)).map((item) => item.Asset.Group.Name);
    return [...new Set([...saved.keys(), ...wornGroups])]
        .map((group) => ({ group, outfitItem: saved.get(group), wornItem: InventoryGet(target, group as AssetGroupName) ?? undefined }))
        .filter(({ outfitItem, wornItem }) => !identical(outfitItem, wornItem))
        .map(({ group, outfitItem, wornItem }) => {
            const locked = !!wornItem && InventoryItemHasEffect(wornItem, "Lock");
            // Add-on hair, eyes or body over a slot the outfit fills: comes off with it.
            const covers = !outfitItem && coveredSlots(group).some((name) => inOutfit.has(name));
            const extra = !outfitItem && groupOf(group)?.Category === "Item";
            return {
                group,
                label: slotLabel(group),
                section: sectionOf(group),
                outfitItem: outfitItem ? itemLabel(outfitItem, target.AssetFamily) : null,
                wornItem: wornItem ? wornLabel(wornItem) : null,
                extra,
                // Other hair and body the outfit leaves empty cannot be emptied.
                fixed: !groupOf(group) ? "missing" : locked ? "locked" : !outfitItem && !extra && !covers && !groupOf(group)?.Clothing ? "untouched" : null,
                mod: groupOf(group) ? undefined : modSlotOf(group)?.mod
            } satisfies Slot;
        })
        .map((slot) => ({ slot, key: sortKey(slot.group) }))
        .sort((a, b) => a.key[0].localeCompare(b.key[0]) || a.key[1].localeCompare(b.key[1]))
        .map(({ slot }) => slot);
}

interface Choices {
    taken: (slot: Slot) => boolean
    setTaken: (slot: Slot, take: boolean) => void
    lockTaken: (lock: string) => boolean
    setLockTaken: (lock: string, take: boolean) => void
    repaints: (() => void)[]
    repaint: () => void
}

interface Category {
    title: string
    rows: () => HTMLElement[]
    count: () => { editable: number; taken: number }
    setAll: (take: boolean) => void
    off: () => string | null
}

/** Per outfit and for the session: which of its items, and which of its locks, reach `target`. Resolves true on Done. */
export function openSlotOptions(target: Character, outfitName: string, rawItems: Record<string, unknown>[]): Promise<boolean> {
    const items = rawItems.map(normalizeItem);
    const toggled = new Set(togglesOf(outfitName));
    const lockSkips = new Set(lockSkipsOf(outfitName));
    const takeOff = new Set(takeOffOf(outfitName));
    const slots = slotsOf(target, items);
    const choices: Choices = {
        taken: (slot) => (slot.extra ? takeOff.has(slot.group) : optIn(slot.section) ? toggled.has(slot.group) : !toggled.has(slot.group)),
        setTaken: (slot, take) => {
            if (slot.extra) void (take ? takeOff.add(slot.group) : takeOff.delete(slot.group));
            else if (optIn(slot.section) === take) toggled.add(slot.group);
            else toggled.delete(slot.group);
        },
        lockTaken: (lock) => !lockSkips.has(lock),
        setLockTaken: (lock, take) => void (take ? lockSkips.delete(lock) : lockSkips.add(lock)),
        repaints: [],
        repaint: () => {
            choices.repaints.forEach((paint) => paint());
            previewToggles(outfitName, { toggles: toggled, lockSkips, takeOff });
        }
    };

    const own = isOwnCharacter(target);
    const slotCategories = SECTIONS.filter((section) => own || OTHERS_SECTIONS.has(section)).map((section) => slotCategory(section, slots.filter((slot) => slot.section === section), choices));
    const categories = [...slotCategories, lockCategory(lockTypesOf(items), items, choices)];

    const view = el("div", "dw-slots");
    // Each view brings its own rows: the repaints of the one left behind go with it.
    const show = (content: HTMLElement) => {
        view.replaceChildren(content);
        view.scrollTop = 0;
        choices.repaint();
    };
    const showOverview = (): void => {
        choices.repaints = [];
        show(overview(categories, slotCategories, choices, (category) => {
            choices.repaints = [];
            show(detail(category, choices, showOverview));
        }));
    };
    showOverview();

    return new Promise((resolve) => {
        const close = (done: boolean) => {
            previewToggles(outfitName, null);
            resolve(done);
        };
        showModal({
            title: t("options.title", { name: outfitName }),
            className: "dw-modal-overlay--beside",
            body: [t("options.intro", { target: CharacterNickname(target) }), view, legend()],
            buttons: [
                { text: t("options.reset"), variant: "secondary", validate: () => (toggled.clear(), lockSkips.clear(), takeOff.clear(), choices.repaint(), false) },
                { text: t("common.cancel"), variant: "secondary", onClick: () => close(false) },
                {
                    text: t("common.done"),
                    onClick: () => {
                        if (toggled.size) session.toggles.set(outfitName, toggled);
                        else session.toggles.delete(outfitName);
                        if (lockSkips.size) session.lockSkips.set(outfitName, lockSkips);
                        else session.lockSkips.delete(outfitName);
                        if (takeOff.size) session.takeOff.set(outfitName, takeOff);
                        else session.takeOff.delete(outfitName);
                        close(true);
                    }
                }
            ],
            onDismiss: () => close(false)
        });
    });
}

function slotCategory(section: Section, slots: Slot[], choices: Choices): Category {
    const editable = slots.filter((slot) => !slot.fixed);
    return {
        title: t(`options.sections.${section}`),
        rows: () => slots.map((slot) => slotRow(slot, choices)),
        count: () => ({ editable: editable.length, taken: editable.filter(choices.taken).length }),
        setAll: (take) => editable.forEach((slot) => choices.setTaken(slot, take)),
        off: () => {
            if (editable.length) return null;
            if (slots.some((slot) => slot.fixed === "locked")) return t("options.off_locked");
            const missing = slots.find((slot) => slot.fixed === "missing");
            return missing ? t("options.off_missing", { mod: missing.mod ?? "" }) : t("options.off_same");
        }
    };
}

/** Lock types of the outfit. Only with "Keep padlocks": the other choices replace every lock. */
function lockCategory(locks: string[], items: OutfitItem[], choices: Choices): Category {
    const keeping = padlockSession.choice === "keep";
    const editable = keeping ? locks : [];
    const uses = (lock: string) => items.filter((item) => savedLockName(item.Property) === lock).length;
    return {
        title: t("options.sections.locks"),
        rows: () => editable.map((lock) => lockRow(lock, uses(lock), choices)),
        count: () => ({ editable: editable.length, taken: editable.filter(choices.lockTaken).length }),
        setAll: (take) => editable.forEach((lock) => choices.setLockTaken(lock, take)),
        off: () => {
            if (!locks.length) return t("options.off_no_locks");
            return keeping ? null : padlockName(padlockSession.choice);
        }
    };
}

/** Ticks a whole category, or clears it when it is already full. */
function toggleAll(category: Category, choices: Choices): void {
    const { editable, taken } = category.count();
    category.setAll(taken < editable);
    choices.repaint();
}

/** Every item slot at once: all from the outfit (worn extras taken off), or all kept as worn. Padlocks stay as chosen. */
function quickChoices(slotCategories: Category[], choices: Choices): HTMLElement {
    const bar = el("div", "dw-cats__quick");
    for (const take of [true, false]) {
        const quick = el("button", "dw-button dw-button--ghost", t(take ? "options.take_everything" : "options.keep_everything"));
        quick.type = "button";
        quick.addEventListener("click", () => {
            slotCategories.forEach((category) => category.setAll(take));
            choices.repaint();
        });
        bar.append(quick);
    }
    return bar;
}

function overview(categories: Category[], slotCategories: Category[], choices: Choices, open: (category: Category) => void): HTMLElement {
    const root = el("div", "dw-slots__overview");
    const list = el("div", "dw-cats");
    root.append(quickChoices(slotCategories, choices), list);
    for (const category of categories) {
        const row = el("div", "dw-cat");
        const label = el("label", "dw-cat__label");
        const box = el("input", "dw-check");
        box.type = "checkbox";
        label.append(box, el("span", "dw-cat__name", category.title));
        const summary = el("span", "dw-cat__summary");
        const more = el("button", "dw-button dw-button--ghost dw-cat__more", t("options.one_by_one"));
        more.type = "button";
        more.addEventListener("click", () => open(category));
        box.addEventListener("change", () => toggleAll(category, choices));
        row.append(label, summary, more);
        list.append(row);

        choices.repaints.push(() => {
            const off = category.off();
            const { editable, taken } = category.count();
            row.classList.toggle("dw-cat--off", !!off);
            box.disabled = !!off;
            more.disabled = !!off;
            box.checked = !off && taken === editable;
            box.indeterminate = !off && taken > 0 && taken < editable;
            summary.textContent = off ?? t("options.taken_count", { taken, total: editable });
        });
    }
    return root;
}

function detail(category: Category, choices: Choices, back: () => void): HTMLElement {
    const root = el("div", "dw-slots__detail");
    const block = el("div", "dw-slots__section");
    // Outside the section: its overflow would stop the header from sticking.
    const head = el("div", "dw-slots__head dw-slots__bar");
    const backButton = el("button", "dw-button dw-button--ghost dw-button--icon");
    backButton.type = "button";
    backButton.title = t("common.back");
    backButton.setAttribute("aria-label", t("common.back"));
    backButton.append(icon(faArrowLeft));
    backButton.addEventListener("click", back);
    const all = el("input", "dw-check");
    all.type = "checkbox";
    all.title = t("options.take_all");
    all.addEventListener("change", () => toggleAll(category, choices));
    head.append(backButton, el("span", "dw-slots__title", category.title), el("span", "dw-slots__count", t("options.take_all")), all);
    block.append(...category.rows());
    root.append(head, block);
    choices.repaints.push(() => {
        const { editable, taken } = category.count();
        all.disabled = editable === 0;
        all.checked = editable > 0 && taken === editable;
        all.indeterminate = taken > 0 && taken < editable;
    });
    return root;
}

function legend(): HTMLElement {
    const root = el("div", "dw-legend");
    const swatches = {
        apply: el("span", "dw-legend__swatch dw-slot--apply"),
        remove: el("span", "dw-legend__swatch dw-slot--remove"),
        keep: el("span", "dw-legend__swatch")
    };
    for (const [state, swatch] of Object.entries(swatches)) {
        const item = el("span", "dw-legend__item");
        item.append(swatch, document.createTextNode(t(`options.legend_${state}`)));
        root.append(item);
    }
    return root;
}

function slotState(slot: Slot, take: boolean): SlotState {
    if (slot.fixed === "locked" || slot.fixed === "missing") return slot.fixed;
    if (slot.fixed) return "fixed";
    if (!take) return "keep";
    return slot.outfitItem ? "apply" : "remove";
}

function tickRow(name: string, detailText: string): HTMLButtonElement {
    const row = el("button", "dw-slot");
    row.type = "button";
    const tick = el("span", "dw-tick");
    tick.append(icon(faCheck));
    row.append(tick, el("span", "dw-slot__name", name), el("span", "dw-slot__item", detailText));
    return row;
}

function slotRow(slot: Slot, choices: Choices): HTMLElement {
    const row = tickRow(slot.label, slot.outfitItem ?? slot.wornItem ?? "");
    row.disabled = !!slot.fixed;
    row.addEventListener("click", () => {
        choices.setTaken(slot, !choices.taken(slot));
        choices.repaint();
    });
    choices.repaints.push(() => {
        const state = slotState(slot, choices.taken(slot));
        row.className = `dw-slot dw-slot--${state === "locked" || state === "missing" ? "fixed" : state}`;
        row.setAttribute("aria-pressed", String(state === "apply" || state === "remove"));
        row.title = [slot.outfitItem && t("options.outfit_has", { item: slot.outfitItem }), slot.wornItem && t("options.wearing", { item: slot.wornItem }), state === "missing" ? t("options.state_missing", { mod: slot.mod ?? "" }) : t(`options.state_${state}`)]
            .filter(Boolean)
            .join("\n");
    });
    return row;
}

function lockRow(lock: string, uses: number, choices: Choices): HTMLElement {
    const row = tickRow(padlockName(lock), t("options.lock_uses", { count: uses }));
    row.addEventListener("click", () => {
        choices.setLockTaken(lock, !choices.lockTaken(lock));
        choices.repaint();
    });
    choices.repaints.push(() => {
        const taken = choices.lockTaken(lock);
        row.className = `dw-slot dw-slot--${taken ? "apply" : "keep"}`;
        row.setAttribute("aria-pressed", String(taken));
    });
    return row;
}
