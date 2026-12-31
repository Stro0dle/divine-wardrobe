import { MAIN_FOLDER } from "@/config";
import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { toasts } from "@/sdk/ui/toasts";
import { store } from "@/storage/store";
import { createFolder, findOutfit, moveOutfits } from "@/outfits/library";
import { askName, drawerNameTaken, folderLabel, guarded, remove } from "../actions";
import { button, iconButton } from "./widgets";

/** "Move to" value for a drawer created on the spot. A drawer name cannot hold \0. */
const NEW_DRAWER = "\u0000new";

export class OutfitSelection {
    /** Selection mode: every click ticks, and the bar stays open even with nothing ticked. */
    public selecting = false;
    public readonly selected = new Set<string>();
    /** Last outfit ticked or unticked, start of a shift-click range. */
    public lastTicked: string | null = null;
    /** Outfits on the rail, in order, after the search. */
    public shownNames: string[] = [];

    /** Leaving selection mode unticks everything. */
    public setSelecting(on: boolean): void {
        this.selecting = on;
        if (!on) {
            this.selected.clear();
            this.lastTicked = null;
        }
    }

    /** `range`: everything from the last outfit ticked to this one takes this one's new state. */
    public toggle(name: string, range = false): void {
        const on = !this.selected.has(name);
        const from = range && this.lastTicked ? this.shownNames.indexOf(this.lastTicked) : -1;
        const to = this.shownNames.indexOf(name);
        const names = from >= 0 && to >= 0 ? this.shownNames.slice(Math.min(from, to), Math.max(from, to) + 1) : [name];
        for (const each of names) {
            if (on) this.selected.add(each);
            else this.selected.delete(each);
        }
        this.lastTicked = name;
    }

    public end(): void {
        this.selected.clear();
        this.selecting = false;
        this.lastTicked = null;
    }
}

export interface BulkHost {
    redraw(): void
    refresh(): void
    setSelecting(on: boolean): void
}

export function renderBulk(bar: HTMLElement, selection: OutfitSelection, host: BulkHost): void {
    const { selected } = selection;
    for (const name of [...selected]) if (!findOutfit(name)) selected.delete(name);
    bar.hidden = !selection.selecting && selected.size === 0;
    if (bar.hidden) {
        bar.replaceChildren();
        return;
    }
    const names = [...selected];
    const none = names.length === 0;
    const count = el("span", "dw-rack__bulk-count", none ? t("outfits.ticked_none") : names.length === 1 ? t("outfits.ticked_one") : t("outfits.ticked", { count: names.length }));

    // Every outfit on the rail (the search's results only, when searching), or none of them.
    const allTicked = selection.shownNames.length > 0 && selection.shownNames.every((name) => selected.has(name));
    const all = button("dw-btn dw-btn--line", allTicked ? t("outfits.untick_shown") : t("outfits.tick_shown", { count: selection.shownNames.length }), "check", () => {
        for (const name of selection.shownNames) {
            if (allTicked) selected.delete(name);
            else selected.add(name);
        }
        selection.lastTicked = null;
        host.redraw();
    });
    all.disabled = selection.shownNames.length === 0;

    const label = el("label", "", t("outfits.store_in"));
    const move = el("select", "dw-pick");
    const option = (text: string, value: string) => {
        const element = el("option", "", text);
        element.value = value;
        return element;
    };
    move.append(option(t("outfits.pick_drawer"), ""));
    // Search results come from several drawers: only one that already holds them all is left out.
    const places = new Set(names.map((name) => findOutfit(name)?.folder ?? MAIN_FOLDER));
    for (const folder of store().folders.filter((folder) => places.size !== 1 || !places.has(folder))) move.append(option(folderLabel(folder), folder));
    move.append(option(t("outfits.new_drawer"), NEW_DRAWER));
    move.disabled = none;
    move.addEventListener("change", () => void moveSelected(selection, host, names, move.value));
    label.append(move);

    const erase = button("dw-btn dw-btn--danger", t("common.delete"), "trash", () => void removeSelected(selection, host, names));
    erase.disabled = none;
    const close = iconButton("dw-round", "close", t("outfits.end_selection"), () => host.setSelecting(false));
    bar.replaceChildren(count, all, label, erase, close);
}

/** `NEW_DRAWER` asks for a name, creates the drawer, then moves into it. */
async function moveSelected(selection: OutfitSelection, host: BulkHost, names: string[], choice: string): Promise<void> {
    if (!choice) return;
    let folder = choice;
    if (choice === NEW_DRAWER) {
        const name = await askName(t("dialogs.folder_name"), "folder", { taken: drawerNameTaken });
        if (!name || guarded(() => createFolder(name)) === null) {
            host.redraw();
            return;
        }
        folder = name;
    }
    const result = guarded(() => moveOutfits(names, folder));
    if (!result) return;
    selection.end();
    if (result.moved) toasts.success({ message: t("toasts.outfits_moved", { count: result.moved, folder: folderLabel(folder) }) });
    if (result.conflicts) toasts.warning({ message: t("toasts.move_conflicts", { count: result.conflicts }) });
    host.refresh();
}

async function removeSelected(selection: OutfitSelection, host: BulkHost, names: string[]): Promise<void> {
    if (await remove(names)) selection.end();
    host.refresh();
}
