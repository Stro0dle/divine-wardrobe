import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Minimal stand-in for the DOM elements `el` makes: enough to read the dialog and click through it. */
class FakeElement {
    className: string;
    textContent: string;
    children: FakeElement[] = [];
    disabled = false;
    checked = false;
    indeterminate = false;
    type = "";
    title = "";
    scrollTop = 0;
    readonly attributes: Record<string, string> = {};
    private readonly listeners: Record<string, (() => void)[]> = {};
    readonly classList = {
        toggle: (name: string, on: boolean) => {
            const names = new Set(this.className.split(" ").filter(Boolean));
            if (on) names.add(name);
            else names.delete(name);
            this.className = [...names].join(" ");
        },
        contains: (name: string) => this.className.split(" ").includes(name)
    };

    constructor(className = "", text = "") {
        this.className = className;
        this.textContent = text;
    }

    append(...nodes: unknown[]): void {
        for (const node of nodes) if (node instanceof FakeElement) this.children.push(node);
    }

    replaceChildren(...nodes: unknown[]): void {
        this.children = [];
        this.append(...nodes);
    }

    setAttribute(name: string, value: string): void {
        this.attributes[name] = value;
    }

    addEventListener(event: string, listener: () => void): void {
        (this.listeners[event] ??= []).push(listener);
    }

    fire(event: "click" | "change"): void {
        if (this.disabled) return;
        this.listeners[event]?.forEach((listener) => listener());
    }

    all(className: string): FakeElement[] {
        const found: FakeElement[] = [];
        const walk = (node: FakeElement) => {
            if (node.classList.contains(className)) found.push(node);
            node.children.forEach(walk);
        };
        this.children.forEach(walk);
        return found;
    }

    one(className: string): FakeElement {
        const found = this.all(className);
        if (found.length !== 1) throw new Error(`${found.length} elements .${className}`);
        return found[0];
    }
}

interface ModalOptionsLike {
    body: unknown[]
    buttons: { text: string; onClick?: () => void; validate?: () => boolean }[]
    onDismiss?: () => void
}

const modal = vi.hoisted(() => ({ last: null as ModalOptionsLike | null }));
const preview = vi.hoisted(() => ({ calls: [] as unknown[][] }));

vi.mock("@/sdk/ui/screen", () => ({ el: (_tag: string, className = "", text?: string) => new FakeElement(className, text ?? "") }));
vi.mock("@/sdk/ui/icons", () => ({ icon: () => new FakeElement("icon") }));
vi.mock("@/sdk/ui/modal", () => ({ showModal: (options: ModalOptionsLike) => void (modal.last = options) }));
vi.mock("@/ui/preview", () => ({ previewToggles: (...args: unknown[]) => void preview.calls.push(args) }));
vi.mock("@/ui/padlockDialog", () => ({ padlockName: (lock: string) => `lock:${lock}` }));
vi.mock("@/i18n", () => ({
    t: (key: string, params?: Record<string, unknown>) => (params ? `${key} ${JSON.stringify(params)}` : key)
}));

import { padlockSession } from "@/outfits/padlocks";
import { resetSession, session } from "@/outfits/session";
import { openSlotOptions } from "@/ui/slotOptions";

// ---- BC stand-ins ----

interface GroupSpec { Category: "Appearance" | "Item"; Clothing?: boolean; BodyCosplay?: boolean; Description?: string; DynamicGroupName?: string }

const GROUPS: Record<string, GroupSpec> = {
    Cloth: { Category: "Appearance", Clothing: true, Description: "Cloth" },
    Shoes: { Category: "Appearance", Clothing: true, Description: "Shoes" },
    Hat: { Category: "Appearance", Clothing: true, Description: "🍔Hat" },
    Wings: { Category: "Appearance", Clothing: true, BodyCosplay: true, Description: "Wings" },
    HairFront: { Category: "Appearance", Description: "Front hair" },
    HairBack: { Category: "Appearance", Description: "Back hair" },
    Eyes: { Category: "Appearance", Description: "Eyes" },
    BodyUpper: { Category: "Appearance", Description: "Body" },
    "新前发_Luzi": { Category: "Appearance", Description: "Front Hair (Over)" },
    "右眼_Luzi": { Category: "Appearance", Description: "Right Eye (Over)" },
    ItemArms: { Category: "Item", Description: "Arms" },
    ItemLegs: { Category: "Item", Description: "Legs" },
    ItemNeck: { Category: "Item", Description: "Collar" },
    ItemNipplesPiercings: { Category: "Item", Description: "Nipple piercings" }
};

interface WornSpec { Color?: unknown; Property?: unknown; Craft?: unknown; locked?: boolean; Description?: string }

function worn(group: string, name: string, spec: WornSpec = {}): Item {
    const property = spec.locked ? { ...(spec.Property as object), Effect: ["Lock"], LockedBy: "MetalPadlock" } : spec.Property;
    return {
        Asset: { Name: name, Description: spec.Description ?? `${name} (asset)`, Group: { Name: group } },
        Color: spec.Color,
        Property: property,
        Craft: spec.Craft
    } as unknown as Item;
}

interface CharacterSpec { own?: boolean; blockCosplay?: boolean; wearing?: Item[] }

function character({ own = true, blockCosplay = false, wearing = [] }: CharacterSpec = {}): Character {
    return {
        MemberNumber: own ? 1 : 2,
        AssetFamily: "Female3DCG",
        Appearance: wearing,
        IsPlayer: () => own,
        OnlineSharedSettings: { BlockBodyCosplay: blockCosplay }
    } as unknown as Character;
}

beforeEach(() => {
    const player = { MemberNumber: 1, IsPlayer: () => true };
    Object.assign(globalThis, {
        Player: player,
        AssetGroup: Object.entries(GROUPS).map(([Name, spec]) => ({ Name, ...spec })),
        AssetGet: (_family: string, group: string, name: string) => (GROUPS[group] ? { Description: `${name} (asset)` } : undefined),
        InventoryGet: (target: Character, group: string) => target.Appearance.find((item) => item.Asset.Group.Name === group) ?? null,
        InventoryItemHasEffect: (item: Item, effect: string) => !!(item.Property?.Effect as string[] | undefined)?.includes(effect as EffectName),
        CharacterNickname: () => "Ann",
        document: { createTextNode: () => ({}) }
    });
    resetSession();
    padlockSession.choice = "keep";
    modal.last = null;
    preview.calls = [];
});

afterEach(() => {
    padlockSession.choice = "keep";
});

// ---- driving the dialog ----

const OUTFIT = "Party";

function open(target: Character, items: Record<string, unknown>[]) {
    const result = openSlotOptions(target, OUTFIT, items);
    const options = modal.last!;
    const view = options.body[1] as FakeElement;
    const button = (text: string) => options.buttons.find((candidate) => candidate.text === text)!;
    const categories = () =>
        view.all("dw-cat").map((row) => ({
            name: row.one("dw-cat__name").textContent,
            summary: row.one("dw-cat__summary").textContent,
            off: row.classList.contains("dw-cat--off"),
            box: row.one("dw-check"),
            more: row.one("dw-cat__more")
        }));
    const category = (key: string) => {
        const found = categories().find((candidate) => candidate.name === `options.sections.${key}`);
        if (!found) throw new Error(`no category ${key}`);
        return found;
    };
    /** Opens a category one by one; returns its rows, then goes back. */
    const rows = (key: string) => {
        category(key).more.fire("click");
        const found = view.all("dw-slot").map((row) => ({
            row,
            name: row.one("dw-slot__name").textContent,
            item: row.one("dw-slot__item").textContent,
            state: row.className.replace("dw-slot dw-slot--", ""),
            disabled: row.disabled,
            title: row.title
        }));
        return found;
    };
    const back = () => view.one("dw-slots__bar").children[0].fire("click");
    const quick = (take: boolean) => view.one("dw-cats__quick").children[take ? 0 : 1].fire("click");
    const done = () => button("common.done").onClick!();
    return { result, options, view, categories, category, rows, back, quick, done, button };
}

const taken = (summary: string) => JSON.parse(summary.replace("options.taken_count ", "")) as { taken: number; total: number };

// ---- tests ----

describe("which slots are listed", () => {
    it("hides a worn item equal to the saved one despite empty-color, key-order and null-Property differences", () => {
        const target = character({
            wearing: [
                worn("Cloth", "Dress", { Color: "Default", Property: { b: 2, a: 1 } }),
                worn("Shoes", "Heels", { Color: ["#000", "Default"], Property: undefined }),
                worn("Hat", "Cap", { Color: "default" })
            ]
        });
        const dialog = open(target, [
            { Group: "Cloth", Name: "Dress", Property: { a: 1, b: 2 } },
            { Group: "Shoes", Name: "Heels", Color: ["#000", ""], Property: null },
            { G: "Hat", N: "Cap", C: "" }
        ]);
        expect(dialog.category("clothing").summary).toBe("options.off_same");
    });

    it("lists a slot whose color, properties or craft differ", () => {
        const target = character({
            wearing: [
                worn("Cloth", "Dress", { Color: "#111" }),
                worn("Shoes", "Heels", { Property: { TypeRecord: { s: 1 } } }),
                worn("Hat", "Cap", { Craft: { Name: "Old cap", MemberNumber: 5 } })
            ]
        });
        const dialog = open(target, [
            { Group: "Cloth", Name: "Dress", Color: "#222" },
            { Group: "Shoes", Name: "Heels", Property: { TypeRecord: { s: 0 } } },
            { Group: "Hat", Name: "Cap", Craft: { Name: "New cap", MemberNumber: 5, Lock: "MetalPadlock" } }
        ]);
        const names = dialog.rows("clothing").map(({ name, item }) => [name, item]);
        // The craft's name labels the item; leading symbols do not count in the sort ("🍔Hat" between Cloth and Shoes).
        expect(names).toEqual([["Cloth", "Dress (asset)"], ["🍔Hat", "New cap"], ["Shoes", "Heels (asset)"]]);
    });

    it("treats a full saved craft and the partial craft a worn item keeps as the same", () => {
        const craft = { Name: "Silk", Description: "Soft", MemberNumber: 5, Private: false };
        const target = character({ wearing: [worn("ItemArms", "Rope", { Craft: craft })] });
        const dialog = open(target, [{ Group: "ItemArms", Name: "Rope", Craft: { ...craft, Lock: "MetalPadlock", TypeRecord: { x: 1 }, Color: "#f00" } }]);
        expect(dialog.category("restraints").summary).toBe("options.off_same");
    });

    // `same(saved.Property ?? null, worn.Property ?? null)`: an empty object is not treated like a missing one,
    // so a worn item with `Property: {}` never matches a saved item without Property (codes, older saves).
    it("treats a worn Property of {} as the same as none", () => {
        const target = character({ wearing: [worn("Cloth", "Dress", { Property: {} })] });
        const dialog = open(target, [{ Group: "Cloth", Name: "Dress" }]);
        expect(dialog.category("clothing").summary).toBe("options.off_same");
    });

    it("treats an array of identical colors as that single color", () => {
        const target = character({ wearing: [worn("Cloth", "Dress", { Color: ["#FF0000", "#FF0000"] })] });
        const dialog = open(target, [{ Group: "Cloth", Name: "Dress", Color: "#FF0000" }]);
        expect(dialog.category("clothing").summary).toBe("options.off_same");
    });

    it("shows every section on the wearer, only what can reach her on someone else", () => {
        const all = ["clothing", "cosplay", "hair", "body", "restraints", "collar", "piercings", "locks"].map((key) => `options.sections.${key}`);
        expect(open(character(), []).categories().map(({ name }) => name)).toEqual(all);
        const others = open(character({ own: false }), []).categories().map(({ name }) => name);
        expect(others).toEqual(all.filter((name) => !name.endsWith("hair") && !name.endsWith("body")));
    });

    it("on someone else, ignores hair and body the outfit carries", () => {
        const target = character({ own: false, wearing: [worn("HairFront", "Short")] });
        const dialog = open(target, [
            { Group: "HairFront", Name: "Long" },
            { Group: "Eyes", Name: "Eyes2" },
            { Group: "Cloth", Name: "Dress" }
        ]);
        dialog.quick(true);
        dialog.done();
        expect(session.toggles.has(OUTFIT)).toBe(false);
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 1, total: 1 });
    });

    it("leaves cosplay out on someone who blocks body cosplay, keeps it on the wearer", () => {
        const items = [{ Group: "Wings", Name: "Angel" }];
        expect(open(character({ own: false, blockCosplay: true }), items).category("cosplay").summary).toBe("options.off_same");
        expect(taken(open(character({ own: false }), items).category("cosplay").summary)).toEqual({ taken: 1, total: 1 });
        expect(taken(open(character({ blockCosplay: true }), items).category("cosplay").summary)).toEqual({ taken: 1, total: 1 });
    });

    it("add-on hair over the outfit's comes off unless kept; add-on eyes when ticked", () => {
        const target = character({ wearing: [worn("新前发_Luzi", "Echo"), worn("右眼_Luzi", "Jade")] });
        const dialog = open(target, [{ Group: "HairFront", Name: "Long" }, { Group: "Eyes", Name: "Eyes2" }]);
        expect(dialog.rows("hair").map(({ name, state }) => [name, state])).toEqual([["Front hair", "apply"], ["Front Hair (Over)", "remove"]]);
        dialog.back();
        expect(dialog.rows("body").map(({ name, state }) => [name, state])).toEqual([["Eyes", "keep"], ["Right Eye (Over)", "keep"]]);
        dialog.back();
        dialog.category("body").box.fire("change");
        dialog.done();
        expect([...session.toggles.get(OUTFIT)!].sort()).toEqual(["Eyes", "右眼_Luzi"].sort());
    });

    it("hair-only outfit: worn clothes can be removed, worn body parts it leaves empty cannot", () => {
        const target = character({ wearing: [worn("Cloth", "Dress"), worn("Eyes", "Eyes1"), worn("HairFront", "Short")] });
        const dialog = open(target, [{ Group: "HairFront", Name: "Long" }]);
        expect(dialog.rows("clothing").map(({ state, item }) => [state, item])).toEqual([["remove", "Dress (asset)"]]);
        dialog.back();
        expect(dialog.rows("hair").map(({ state }) => state)).toEqual(["apply"]);
        dialog.back();
        // Worn eyes the outfit has nothing for: listed as fixed, so the section has nothing editable and is off.
        const body = dialog.category("body");
        expect(body.summary).toBe("options.off_same");
        expect(body.more.disabled).toBe(true);
        dialog.quick(true);
        dialog.done();
        expect(session.toggles.has(OUTFIT)).toBe(false);
        expect(session.takeOff.get(OUTFIT)).toBeUndefined();
    });
});

describe("locked and missing slots", () => {
    it("a locked worn item cannot change, and turns its section off when nothing else can", () => {
        const target = character({ wearing: [worn("ItemArms", "Cuffs", { locked: true })] });
        const dialog = open(target, [{ Group: "ItemArms", Name: "Rope" }]);
        const restraints = dialog.category("restraints");
        expect(restraints.summary).toBe("options.off_locked");
        expect(restraints.off).toBe(true);
        expect(restraints.box.disabled).toBe(true);
        dialog.quick(true);
        dialog.quick(false);
        dialog.done();
        expect(session.toggles.has(OUTFIT)).toBe(false);
    });

    it("a locked slot does not count, the others of its section still do", () => {
        const target = character({ wearing: [worn("ItemArms", "Cuffs", { locked: true })] });
        const dialog = open(target, [{ Group: "ItemArms", Name: "Rope" }, { Group: "ItemLegs", Name: "Rope" }]);
        expect(taken(dialog.category("restraints").summary)).toEqual({ taken: 1, total: 1 });
        const rows = dialog.rows("restraints");
        expect(rows.map(({ name, state, disabled }) => [name, state, disabled])).toEqual([["Arms", "fixed", true], ["Legs", "apply", false]]);
        expect(rows[0].title).toContain("options.state_locked");
    });

    it("an add-on slot not loaded is shown, named after the slot it copies, right after it, and fixed", () => {
        const dialog = open(character(), [{ Group: "Cloth_SCE", Name: "Shirt" }, { Group: "Cloth", Name: "Dress" }, { Group: "Shoes", Name: "Heels" }]);
        const rows = dialog.rows("clothing");
        expect(rows.map(({ name, state }) => [name, state])).toEqual([["Cloth", "apply"], ["Cloth 2", "fixed"], ["Shoes", "apply"]]);
        // Not loaded: no description to look up, the saved name is shown.
        expect(rows[1].item).toBe("Shirt");
        expect(rows[1].title).toContain('options.state_missing {"mod":"SCE"}');
    });

    it("a section holding only a missing add-on slot says which add-on", () => {
        const dialog = open(character(), [{ Group: "Cloth_SCE", Name: "Shirt" }]);
        expect(dialog.category("clothing").summary).toBe('options.off_missing {"mod":"SCE"}');
    });

    it("on someone else, an add-on's clothing copy is listed but its body slot is not", () => {
        const dialog = open(character({ own: false }), [{ Group: "Cloth_SCE", Name: "Shirt" }, { Group: "左眼_Luzi", Name: "Eye" }]);
        expect(dialog.category("clothing").summary).toBe('options.off_missing {"mod":"SCE"}');
    });
});

describe("choices per slot", () => {
    it("defaults: clothing and restraints taken, body not, worn extras kept", () => {
        const target = character({ wearing: [worn("ItemNeck", "Collar"), worn("ItemNipplesPiercings", "Rings"), worn("Eyes", "Eyes1")] });
        const dialog = open(target, [{ Group: "Cloth", Name: "Dress" }, { Group: "ItemArms", Name: "Rope" }, { Group: "Eyes", Name: "Eyes2" }]);
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 1, total: 1 });
        expect(taken(dialog.category("restraints").summary)).toEqual({ taken: 1, total: 1 });
        expect(taken(dialog.category("body").summary)).toEqual({ taken: 0, total: 1 });
        expect(taken(dialog.category("collar").summary)).toEqual({ taken: 0, total: 1 });
        expect(taken(dialog.category("piercings").summary)).toEqual({ taken: 0, total: 1 });
        expect(dialog.rows("collar").map(({ state, item }) => [state, item])).toEqual([["keep", "Collar (asset)"]]);
    });

    it("clicking rows: keeping clothing and taking body go to toggles, taking off an extra goes to takeOff", () => {
        const target = character({ wearing: [worn("ItemNeck", "Collar"), worn("Eyes", "Eyes1")] });
        const dialog = open(target, [{ Group: "Cloth", Name: "Dress" }, { Group: "Eyes", Name: "Eyes2" }]);
        for (const key of ["clothing", "body", "collar"]) {
            const [row] = dialog.rows(key);
            row.row.fire("click");
            dialog.back();
        }
        dialog.done();
        expect([...session.toggles.get(OUTFIT)!].sort()).toEqual(["Cloth", "Eyes"]);
        expect([...session.takeOff.get(OUTFIT)!]).toEqual(["ItemNeck"]);
        expect(session.lockSkips.has(OUTFIT)).toBe(false);
    });

    it("a taken extra reads as removed, a taken outfit item as applied", () => {
        const target = character({ wearing: [worn("ItemNeck", "Collar")] });
        const dialog = open(target, [{ Group: "ItemArms", Name: "Rope" }]);
        const [collar] = dialog.rows("collar");
        collar.row.fire("click");
        expect(collar.row.className).toBe("dw-slot dw-slot--remove");
        expect(collar.row.attributes["aria-pressed"]).toBe("true");
    });

    it("starts from the choices already made for the outfit", () => {
        session.toggles.set(OUTFIT, new Set(["Cloth", "Eyes"]));
        session.takeOff.set(OUTFIT, new Set(["ItemNeck"]));
        const target = character({ wearing: [worn("ItemNeck", "Collar")] });
        const dialog = open(target, [{ Group: "Cloth", Name: "Dress" }, { Group: "Eyes", Name: "Eyes2" }]);
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 0, total: 1 });
        expect(taken(dialog.category("body").summary)).toEqual({ taken: 1, total: 1 });
        expect(taken(dialog.category("collar").summary)).toEqual({ taken: 1, total: 1 });
    });

    it("the category box takes the rest when partly taken, then clears it when full", () => {
        const dialog = open(character(), [{ Group: "Cloth", Name: "Dress" }, { Group: "Shoes", Name: "Heels" }]);
        const [first] = dialog.rows("clothing");
        first.row.fire("click");
        dialog.back();
        expect(dialog.category("clothing").box.indeterminate).toBe(true);
        dialog.category("clothing").box.fire("change");
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 2, total: 2 });
        expect(dialog.category("clothing").box.checked).toBe(true);
        dialog.category("clothing").box.fire("change");
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 0, total: 2 });
    });
});

describe("All from the outfit / Keep all mine / Reset", () => {
    const target = () => character({ wearing: [worn("ItemNeck", "Collar"), worn("Eyes", "Eyes1"), worn("ItemArms", "Cuffs", { locked: true })] });
    const items = [{ Group: "Cloth", Name: "Dress" }, { Group: "Eyes", Name: "Eyes2" }, { Group: "ItemArms", Name: "Rope", Property: { LockedBy: "MetalPadlock" } }];

    it("all from the outfit takes body slots and takes off extras, padlocks untouched", () => {
        const dialog = open(target(), items);
        const [lock] = dialog.rows("locks");
        lock.row.fire("click");
        dialog.back();
        dialog.quick(true);
        dialog.done();
        expect([...session.toggles.get(OUTFIT)!]).toEqual(["Eyes"]);
        expect([...session.takeOff.get(OUTFIT)!]).toEqual(["ItemNeck"]);
        expect([...session.lockSkips.get(OUTFIT)!]).toEqual(["MetalPadlock"]);
    });

    it("keep all mine keeps every editable slot, skips locked ones", () => {
        const dialog = open(target(), items);
        dialog.quick(false);
        dialog.done();
        expect([...session.toggles.get(OUTFIT)!]).toEqual(["Cloth"]);
        expect(session.takeOff.has(OUTFIT)).toBe(false);
    });

    it("reset clears every choice, keeps the dialog open; done then drops the outfit's entries", async () => {
        session.toggles.set(OUTFIT, new Set(["Cloth"]));
        session.lockSkips.set(OUTFIT, new Set(["MetalPadlock"]));
        session.takeOff.set(OUTFIT, new Set(["ItemNeck"]));
        const dialog = open(target(), items);
        expect(dialog.button("options.reset").validate!()).toBe(false);
        expect(taken(dialog.category("clothing").summary)).toEqual({ taken: 1, total: 1 });
        expect(preview.calls.at(-1)?.[1]).toEqual({ toggles: new Set(), lockSkips: new Set(), takeOff: new Set() });
        dialog.done();
        await expect(dialog.result).resolves.toBe(true);
        expect([session.toggles.has(OUTFIT), session.lockSkips.has(OUTFIT), session.takeOff.has(OUTFIT)]).toEqual([false, false, false]);
        expect(preview.calls.at(-1)).toEqual([OUTFIT, null]);
    });

    it("cancel and dismiss leave the session as it was", async () => {
        session.toggles.set(OUTFIT, new Set(["Cloth"]));
        const dialog = open(target(), items);
        dialog.quick(true);
        dialog.button("common.cancel").onClick!();
        await expect(dialog.result).resolves.toBe(false);
        expect([...session.toggles.get(OUTFIT)!]).toEqual(["Cloth"]);
        const again = open(target(), items);
        again.quick(true);
        again.options.onDismiss!();
        await expect(again.result).resolves.toBe(false);
        expect([...session.toggles.get(OUTFIT)!]).toEqual(["Cloth"]);
    });
});

describe("padlocks", () => {
    const items = [
        { Group: "ItemArms", Name: "Rope", Property: { LockedBy: "MetalPadlock" } },
        { Group: "ItemLegs", Name: "Rope", Property: { LockedBy: "MetalPadlock" } },
        { Group: "ItemNeck", Name: "Collar", Property: { LockedBy: "ExclusivePadlock", UltimatePadlock: true } },
        { Group: "Cloth", Name: "Dress", Property: { LockedBy: "" } }
    ];

    it("lists each lock type once, sorted, with how many items use it", () => {
        const dialog = open(character(), items);
        expect(taken(dialog.category("locks").summary)).toEqual({ taken: 2, total: 2 });
        expect(dialog.rows("locks").map(({ name, item }) => [name, item])).toEqual([
            ["lock:MetalPadlock", 'options.lock_uses {"count":2}'],
            ["lock:UltimatePadlock", 'options.lock_uses {"count":1}']
        ]);
    });

    it("a lock type left off goes to lockSkips", () => {
        const dialog = open(character(), items);
        const [, divine] = dialog.rows("locks");
        divine.row.fire("click");
        expect(divine.row.className).toBe("dw-slot dw-slot--keep");
        dialog.done();
        expect([...session.lockSkips.get(OUTFIT)!]).toEqual(["UltimatePadlock"]);
    });

    it("off when the outfit has no locks", () => {
        expect(open(character(), [{ Group: "Cloth", Name: "Dress" }]).category("locks").summary).toBe("options.off_no_locks");
    });

    it("off, naming the chosen padlock, when padlocks are not kept", () => {
        padlockSession.choice = "TimerPadlock";
        const locks = open(character(), items).category("locks");
        expect(locks.summary).toBe("lock:TimerPadlock");
        expect(locks.off).toBe(true);
    });
});
