import { LIMITS, MAIN_FOLDER, MOD_NAME, MOD_VERSION } from "@/config";
import { LANGUAGES, setLanguage, t } from "@/i18n";
import { el, Screen, type NavHandle } from "@/sdk/ui/screen";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/sdk/ui/layout";
import { toasts } from "@/sdk/ui/toasts";
import { commit, outfitItems, store, storedSize, type Outfit } from "@/storage/store";
import { createFolder, deleteFolder, findOutfit, folderExists, moveOutfits, moveWithinFolder, outfitsIn, pinnedFolders, renameFolder, setMainFolderName, setPinned } from "@/outfits/library";
import { needsSettings, padlockChoices, padlockSession, type PadlockChoice } from "@/outfits/padlocks";
import { copyChoiceCount, openFolder, session, toggleCount } from "@/outfits/session";
import { isOwnCharacter } from "@/outfits/apply";
import { askName, backupToFile, canDress, copyText, currentShareCode, deleteAll, drawerNameTaken, folderLabel, guarded, importBcomAgain, importOutfit, outfitMeta, outfitShareCode, remove, rename, restoreFromFile, saveCurrent, saveFilteredCopy, wear } from "./actions";
import { armoireIcon, hangerHook, type ArmoireIcon } from "./armoireIcons";
import { ensureArmoireStyles } from "./armoireStyles";
import { configurePadlock, padlockName } from "./padlockDialog";
import { drawPreview, invalidatePreview } from "./preview";
import { openSlotOptions } from "./slotOptions";

interface CanvasRect { x: number; y: number; width: number; height: number }

function canvasRectOf(element: HTMLElement): CanvasRect | null {
    const canvas = typeof MainCanvas !== "undefined" ? MainCanvas?.canvas?.getBoundingClientRect() : undefined;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return null;
    const sx = CANVAS_WIDTH / canvas.width;
    const sy = CANVAS_HEIGHT / canvas.height;
    return { x: (box.left - canvas.left) * sx, y: (box.top - canvas.top) * sy, width: box.width * sx, height: box.height * sy };
}

/** Fits a character (500 × 1000 units at zoom 1) in `glass`, standing on its bottom edge. */
function fitIn(glass: CanvasRect): { x: number; y: number; zoom: number } {
    const zoom = Math.min(1, (glass.height - 24) / 1000, (glass.width - 10) / 500);
    return { x: glass.x + (glass.width - 500 * zoom) / 2, y: glass.y + glass.height - 1000 * zoom - 8, zoom };
}

function button(className: string, text: string, glyph?: ArmoireIcon, onClick?: () => void): HTMLButtonElement {
    const element = el("button", className);
    element.type = "button";
    if (glyph) element.append(armoireIcon(glyph));
    if (text) element.append(el("span", "", text));
    if (onClick) element.addEventListener("click", onClick);
    return element;
}

/** Icon only: the label is its name and tooltip. */
function iconButton(className: string, glyph: ArmoireIcon, label: string, onClick: (event: MouseEvent) => void): HTMLButtonElement {
    const element = button(className, "", glyph);
    element.title = label;
    element.setAttribute("aria-label", label);
    element.addEventListener("click", (event) => {
        event.stopPropagation();
        onClick(event);
    });
    return element;
}

const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const matches = (outfit: Outfit, query: string) => !query || fold(outfit.name).includes(query);
const countText = (count: number) => (count === 0 ? t("folders.count_empty") : t(count === 1 ? "folders.count_one" : "folders.count", { count }));

/** "Move to" value for a drawer created on the spot. A drawer name cannot hold \0. */
const NEW_DRAWER = "\u0000new";

/** Scrolling past hangers must not rebuild the preview for each one. */
const HOVER_DELAY = 120;
/** The mirror repaints at most this often (ms) while nothing changes: blinking and animated items stay smooth. */
const MIRROR_FRAME = 33;
/** Below this canvas height (CSS px: phones, small tablets), the armoire's text is larger and the layout compact. */
const COMPACT_HEIGHT = 600;
const COMPACT_TEXT = 1.4;
/** No hover on touch screens: the hints say "tap". */
const touchOnly = () => typeof matchMedia === "function" && matchMedia("(hover: none)").matches;
/** Hangers whose piece count is worked out per tick: a large folder must not freeze the opening. */
const META_BATCH = 40;

type DrawerSort = "az" | "recent" | "size";
const SORTS: readonly DrawerSort[] = ["az", "recent", "size"];
const TAB = { outfits: 0, folders: 1, vault: 2 } as const;

export class WardrobeScreen extends Screen {
    private query = "";
    private reordering = false;
    /** Selection mode: every click ticks, and the bar stays open even with nothing ticked. */
    private selecting = false;
    private selectButton: HTMLButtonElement | null = null;
    /** Last outfit ticked or unticked, start of a shift-click range. */
    private lastTicked: string | null = null;
    /** Outfits on the rail, in order, after the search. */
    private shownNames: string[] = [];
    private confirming = false;
    private readonly selected = new Set<string>();
    private hovered: string | null = null;
    private hoverTimer: number | undefined;
    /** Folder and search the rack shows: its scroll is kept while they stay the same. */
    private rackView = "";
    /** Resolved on hover and focus changes, not every frame (reading the store checks localStorage). */
    private shown: Outfit | null = null;
    private redraw: (() => void) | null = null;
    private page: number = TAB.outfits;
    private tabs: NavHandle | null = null;
    private metaQueue: [HTMLElement, Outfit][] = [];
    private metaTimer: number | undefined;
    private drawerQuery = "";
    private drawerSort: DrawerSort = "az";
    /** Drawer shown open in the chest; the rail's folder until another is picked. */
    private openDrawer: string | null = null;

    public constructor(private readonly target: Character, private readonly leave: () => void, private readonly studio: (outfit: string | null) => void) {
        super();
    }

    public get title(): string {
        return MOD_NAME;
    }

    protected override get subtitle(): string {
        const name = CharacterNickname(this.target);
        return isOwnCharacter(this.target) ? t("wardrobe.own", { name }) : t("wardrobe.dressing", { name });
    }

    protected override get shellClass(): string {
        return "dw-armoire";
    }

    protected override get opaqueShell(): boolean {
        return true;
    }

    protected override shellTextScale(canvas: DOMRect): number {
        return canvas.height < COMPACT_HEIGHT ? COMPACT_TEXT : 1;
    }

    protected override onLoad(): void {
        ensureArmoireStyles();
        this.tabs = this.nav({
            tabs: true,
            items: [
                { label: t("nav.outfits"), icon: armoireIcon("hanger"), load: (page) => this.outfitsPage(page) },
                { label: t("nav.folders"), icon: armoireIcon("drawers"), load: (page) => this.foldersPage(page) },
                { label: t("nav.vault"), icon: armoireIcon("chest"), load: (page) => this.vaultPage(page) }
            ],
            initial: this.page,
            onSelect: (index) => {
                this.page = index;
            }
        });
    }

    protected override onExit(): void {
        this.leave();
    }

    private refresh(): void {
        invalidatePreview();
        this.redraw?.();
    }

    private focusedOutfit(): Outfit | null {
        return session.focused ? findOutfit(session.focused) : null;
    }

    private updateShown(): void {
        this.shown = (this.hovered ? findOutfit(this.hovered) : null) ?? this.focusedOutfit();
    }

    /** The page's root: fills the space under the header. */
    private pageRoot(page: HTMLElement, className: string): HTMLDivElement {
        page.classList.add("dw-main--fill");
        this.onDispose(() => page.classList.remove("dw-main--fill"));
        return this.container({ parent: page, className });
    }

    // ---- The mirror -------------------------------------------------------------------------------

    /**
     * BC draws characters on its canvas, which the armoire covers. The character is drawn there each frame,
     * at the glass's place, then copied into the glass's own canvas.
     */
    private mirror(parent: HTMLElement, look: () => Outfit | null): void {
        const section = this.container({ parent, className: "dw-mirror" });
        const frame = el("div", "dw-mirror__frame");
        const glass = el("div", "dw-mirror__glass");
        const canvas = el("canvas", "dw-mirror__canvas");
        canvas.setAttribute("role", "img");
        glass.append(canvas);
        frame.append(glass);
        const plate = el("div", "dw-mirror__plate");
        const title = el("p", "dw-mirror__title");
        const hint = el("p", "dw-mirror__hint");
        plate.append(title, hint);
        section.append(frame, plate);

        let texts = "";
        let painted = { at: 0, outfit: null as Outfit | null, rect: "" };
        this.onRefresh(() => {
            const outfit = look();
            const [label, note] = outfit
                ? [t("mirror.trying", { name: outfit.name }), t("mirror.trying_hint")]
                : [t("mirror.as_is", { name: CharacterNickname(this.target) }), t("mirror.as_is_hint")];
            if (`${label}\u0000${note}` !== texts) {
                texts = `${label}\u0000${note}`;
                title.textContent = label;
                title.title = label;
                hint.textContent = note;
                canvas.setAttribute("aria-label", label);
            }
            // A new outfit or a moved glass paints at once; otherwise at most every MIRROR_FRAME ms.
            const rect = canvasRectOf(glass);
            if (!rect) return;
            const where = `${Math.round(rect.x)},${Math.round(rect.y)},${Math.round(rect.width)},${Math.round(rect.height)}`;
            const now = performance.now();
            if (outfit === painted.outfit && where === painted.rect && now - painted.at < MIRROR_FRAME) return;
            painted = { at: now, outfit, rect: where };
            this.paintMirror(glass, canvas, rect, outfit);
        });
    }

    private paintMirror(glass: HTMLElement, canvas: HTMLCanvasElement, rect: CanvasRect, outfit: Outfit | null): void {
        if (typeof MainCanvas === "undefined" || !MainCanvas?.canvas) return;
        const out = canvas.getContext("2d");
        if (!out) return;
        const source = MainCanvas.canvas;
        const sx = source.width / CANVAS_WIDTH;
        const sy = source.height / CANVAS_HEIGHT;
        // No more pixels than BC's canvas has there: a phone's 3x screen would only copy upscaled ones.
        const ratio = window.devicePixelRatio || 1;
        const width = Math.max(1, Math.round(Math.min(glass.clientWidth * ratio, rect.width * sx)));
        const height = Math.max(1, Math.round(Math.min(glass.clientHeight * ratio, rect.height * sy)));
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        MainCanvas.clearRect(rect.x, rect.y, rect.width, rect.height);
        const { x, y, zoom } = fitIn(rect);
        drawPreview(this.target, outfit, x, y, zoom);
        out.clearRect(0, 0, width, height);
        out.drawImage(source, rect.x * sx, rect.y * sy, rect.width * sx, rect.height * sy, 0, 0, width, height);
    }

    // ---- Tenues: the rack ---------------------------------------------------------------------------

    private outfitsPage(page: HTMLElement): void {
        if (!folderExists(session.folder)) session.folder = MAIN_FOLDER;
        const layout = this.pageRoot(page, "dw-wardrobe");
        const rack = this.container({ parent: layout, className: "dw-rack" });
        rack.setAttribute("role", "region");
        rack.setAttribute("aria-label", t("outfits.rack"));
        const tools = el("div", "dw-rack__tools");
        const head = el("div", "dw-rack__head");
        const rod = el("div", "dw-rack__rod");
        rod.setAttribute("aria-hidden", "true");
        const grid = el("div", "dw-rack__grid");
        const bulk = el("div", "dw-rack__bulk");
        const recents = el("div", "dw-recents");
        rack.append(tools, head, rod, grid, bulk, recents);

        const chosen = this.container({ parent: layout, className: "dw-chosen" });
        chosen.setAttribute("role", "region");
        chosen.setAttribute("aria-label", t("outfits.chosen"));
        this.mirror(layout, () => this.shown);

        this.toolbar(tools);
        this.redraw = () => {
            this.renderRack(head, grid);
            this.renderBulk(bulk);
            this.renderRecents(recents);
            this.renderChosen(chosen);
            this.updateShown();
        };
        this.onDispose(() => {
            window.clearTimeout(this.hoverTimer);
            window.clearTimeout(this.metaTimer);
            this.metaQueue = [];
            this.redraw = null;
            this.hovered = null;
            this.shown = null;
            this.confirming = false;
        });
        this.redraw();
    }

    private toolbar(parent: HTMLElement): void {
        const save = button("dw-btn dw-btn--gold", t("outfits.save_current"), "save", () => void this.saveCurrent());
        // Its text is hidden on small screens.
        save.title = t("outfits.save_current");
        save.setAttribute("aria-label", t("outfits.save_current"));
        const importButton = iconButton("dw-square", "importCode", t("outfits.import_code"), () => void this.afterAsync(importOutfit()));
        const exportButton = iconButton("dw-square", "exportCode", t("outfits.copy_current"), () => copyText(currentShareCode(this.target), t("toasts.code_copied")));
        const search = el("label", "dw-search");
        const input = el("input");
        input.type = "search";
        input.placeholder = t("outfits.search");
        input.setAttribute("aria-label", t("outfits.search"));
        input.spellcheck = false;
        input.value = this.query;
        input.addEventListener("input", () => {
            this.query = fold(input.value.trim());
            this.redraw?.();
        });
        search.append(armoireIcon("search"), input);
        const reorder = iconButton("dw-square dw-square--plain", "reorder", t("outfits.reorder"), () => {
            this.reordering = !this.reordering;
            reorder.setAttribute("aria-pressed", String(this.reordering));
            this.redraw?.();
        });
        reorder.setAttribute("aria-pressed", String(this.reordering));
        const select = iconButton("dw-square dw-square--plain", "check", t("outfits.selecting"), () => this.setSelecting(!this.selecting));
        select.setAttribute("aria-pressed", String(this.selecting));
        this.selectButton = select;
        const empty = iconButton("dw-square dw-square--plain dw-square--rose", "trash", t("outfits.delete_all"), () => void this.deleteAll());
        parent.append(save, importButton, exportButton, search, select, reorder, empty);
    }

    /** Leaving selection mode unticks everything. */
    private setSelecting(on: boolean): void {
        this.selecting = on;
        if (!on) {
            this.selected.clear();
            this.lastTicked = null;
        }
        this.redraw?.();
    }

    private async deleteAll(): Promise<void> {
        if (await deleteAll()) this.selected.clear();
        this.refresh();
    }

    private async afterAsync(action: Promise<unknown>): Promise<void> {
        await action;
        this.refresh();
    }

    private async saveCurrent(): Promise<void> {
        const name = await saveCurrent(this.target);
        if (name) session.focused = name;
        this.confirming = false;
        this.refresh();
    }

    private renderRack(head: HTMLElement, grid: HTMLElement): void {
        const view = `${session.folder}\u0000${this.query}`;
        const top = view === this.rackView ? grid.scrollTop : 0;
        this.rackView = view;

        const outfits = outfitsIn(session.folder);
        const title = el("h2", "dw-rack__title", t("outfits.rack_title", { folder: folderLabel(session.folder) }));
        title.title = title.textContent ?? "";
        // The limit is for the whole wardrobe, so that count is too.
        const count = el("span", "dw-rack__count", t("outfits.rack_count", { here: outfits.length, total: store().outfits.length, max: LIMITS.outfits }));
        head.replaceChildren(title, count);

        window.clearTimeout(this.metaTimer);
        this.metaQueue = [];
        const shown = outfits.filter((outfit) => matches(outfit, this.query));
        this.shownNames = shown.map((outfit) => outfit.name);
        grid.replaceChildren(...shown.map((outfit, index) => this.hanger(outfit, index, shown.length)));
        if (shown.length === 0) grid.append(el("p", "dw-rack__empty", t(this.query ? "outfits.no_match" : "outfits.empty")));
        grid.scrollTop = top;
        this.fillMeta();
    }

    /** Piece counts need each outfit decoded: done a batch per tick, after the hangers show. */
    private fillMeta(): void {
        const batch = this.metaQueue.splice(0, META_BATCH);
        for (const [element, outfit] of batch) element.textContent = outfitMeta(outfit);
        if (this.metaQueue.length) this.metaTimer = window.setTimeout(() => this.fillMeta(), 0);
    }

    private setHovered(name: string | null): void {
        window.clearTimeout(this.hoverTimer);
        this.hoverTimer = window.setTimeout(() => {
            this.hovered = name;
            this.updateShown();
        }, name ? HOVER_DELAY : 0);
    }

    private hanger(outfit: Outfit, index: number, total: number): HTMLElement {
        const focused = session.focused === outfit.name;
        const ticked = this.selected.has(outfit.name);
        const wrap = el("div", "dw-hanger");
        if (focused) wrap.classList.add("dw-hanger--on");
        if (ticked) wrap.classList.add("dw-hanger--ticked");

        const card = el("button", "dw-hanger__card");
        card.type = "button";
        card.setAttribute("aria-pressed", String(focused));
        card.title = outfit.name;
        const paper = el("span", "dw-hanger__paper");
        const meta = el("span", "dw-hanger__meta");
        paper.append(el("span", "dw-hanger__name", outfit.name), meta);
        card.append(hangerHook(), paper);
        this.metaQueue.push([meta, outfit]);
        // In selection mode, or while some are ticked, a click ticks (shift: the whole range); otherwise it shows the outfit.
        card.addEventListener("click", (event) => (this.selecting || this.selected.size > 0 ? this.toggleSelected(outfit.name, event.shiftKey) : this.focusOutfit(outfit.name)));
        card.addEventListener("dblclick", () => !this.selecting && this.askWear(outfit.name));
        card.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && this.setHovered(outfit.name));
        card.addEventListener("pointerleave", (event) => event.pointerType === "mouse" && this.setHovered(null));

        const tick = iconButton("dw-hanger__tick", "check", t("outfits.tick", { name: outfit.name }), (event) => this.toggleSelected(outfit.name, event.shiftKey));
        tick.title = t("outfits.select");
        tick.setAttribute("aria-pressed", String(ticked));
        wrap.append(card, tick);

        if (this.reordering && !this.query) {
            const moves = el("span", "dw-hanger__moves");
            const up = iconButton("", "up", t("outfits.move_up"), () => this.move(outfit.name, -1));
            const down = iconButton("", "down", t("outfits.move_down"), () => this.move(outfit.name, 1));
            up.disabled = index === 0;
            down.disabled = index === total - 1;
            moves.append(up, down);
            wrap.append(moves);
        }
        return wrap;
    }

    private move(name: string, direction: -1 | 1): void {
        guarded(() => moveWithinFolder(name, direction));
        this.redraw?.();
    }

    /** `range`: everything from the last outfit ticked to this one takes this one's new state. */
    private toggleSelected(name: string, range = false): void {
        const on = !this.selected.has(name);
        const from = range && this.lastTicked ? this.shownNames.indexOf(this.lastTicked) : -1;
        const to = this.shownNames.indexOf(name);
        const names = from >= 0 && to >= 0 ? this.shownNames.slice(Math.min(from, to), Math.max(from, to) + 1) : [name];
        for (const each of names) {
            if (on) this.selected.add(each);
            else this.selected.delete(each);
        }
        this.lastTicked = name;
        this.redraw?.();
    }

    private focusOutfit(name: string): void {
        session.focused = session.focused === name ? null : name;
        this.confirming = false;
        this.refresh();
    }

    /** Wearing always asks first: the chosen outfit's card turns into the question. */
    private askWear(name: string): void {
        session.focused = name;
        this.confirming = true;
        this.refresh();
    }

    private renderBulk(bar: HTMLElement): void {
        for (const name of [...this.selected]) if (!findOutfit(name)) this.selected.delete(name);
        this.selectButton?.setAttribute("aria-pressed", String(this.selecting));
        bar.hidden = !this.selecting && this.selected.size === 0;
        if (bar.hidden) {
            bar.replaceChildren();
            return;
        }
        const names = [...this.selected];
        const none = names.length === 0;
        const count = el("span", "dw-rack__bulk-count", none ? t("outfits.ticked_none") : names.length === 1 ? t("outfits.ticked_one") : t("outfits.ticked", { count: names.length }));

        // Every outfit on the rail (the search's results only, when searching), or none of them.
        const allTicked = this.shownNames.length > 0 && this.shownNames.every((name) => this.selected.has(name));
        const all = button("dw-btn dw-btn--line", allTicked ? t("outfits.untick_shown") : t("outfits.tick_shown", { count: this.shownNames.length }), "check", () => {
            for (const name of this.shownNames) {
                if (allTicked) this.selected.delete(name);
                else this.selected.add(name);
            }
            this.lastTicked = null;
            this.redraw?.();
        });
        all.disabled = this.shownNames.length === 0;

        const label = el("label", "", t("outfits.store_in"));
        const move = el("select", "dw-pick");
        const option = (text: string, value: string) => {
            const element = el("option", "", text);
            element.value = value;
            return element;
        };
        move.append(option(t("outfits.pick_drawer"), ""));
        for (const folder of store().folders.filter((folder) => folder !== session.folder)) move.append(option(folderLabel(folder), folder));
        move.append(option(t("outfits.new_drawer"), NEW_DRAWER));
        move.disabled = none;
        move.addEventListener("change", () => void this.moveSelected(names, move.value));
        label.append(move);

        const erase = button("dw-btn dw-btn--danger", t("common.delete"), "trash", () => void this.removeSelected(names));
        erase.disabled = none;
        const close = iconButton("dw-round", "close", t("outfits.end_selection"), () => this.setSelecting(false));
        bar.replaceChildren(count, all, label, erase, close);
    }

    /** `NEW_DRAWER` asks for a name, creates the drawer, then moves into it. */
    private async moveSelected(names: string[], choice: string): Promise<void> {
        if (!choice) return;
        let folder = choice;
        if (choice === NEW_DRAWER) {
            const name = await askName(t("dialogs.folder_name"), "folder", { taken: drawerNameTaken });
            if (!name || guarded(() => createFolder(name)) === null) {
                this.redraw?.();
                return;
            }
            folder = name;
        }
        const result = guarded(() => moveOutfits(names, folder));
        if (!result) return;
        this.endSelection();
        if (result.moved) toasts.success({ message: t("toasts.outfits_moved", { count: result.moved, folder: folderLabel(folder) }) });
        if (result.conflicts) toasts.warning({ message: t("toasts.move_conflicts", { count: result.conflicts }) });
        this.refresh();
    }

    private async removeSelected(names: string[]): Promise<void> {
        if (await remove(names)) this.endSelection();
        this.refresh();
    }

    /** After moving or deleting: nothing ticked, out of selection mode. */
    private endSelection(): void {
        this.selected.clear();
        this.selecting = false;
        this.lastTicked = null;
    }

    /** The open folder, then those opened lately, then the others: three at most. */
    private recentFolders(): string[] {
        const all = store().folders;
        const others = all.filter((folder) => folder !== MAIN_FOLDER).sort((a, b) => a.localeCompare(b));
        const order = [session.folder, ...session.recentFolders, MAIN_FOLDER, ...others];
        return [...new Set(order)].filter((folder) => all.includes(folder)).slice(0, 3);
    }

    private renderRecents(row: HTMLElement): void {
        const chips = el("div", "dw-recents__chips");
        for (const folder of this.recentFolders()) {
            const chip = button("dw-chip-drawer", "", "drawers", () => this.showFolder(folder));
            if (folder === session.folder) chip.setAttribute("aria-current", "true");
            chip.title = folderLabel(folder);
            chip.append(el("span", "dw-chip-drawer__name", folderLabel(folder)), el("span", "dw-chip-drawer__badge", String(outfitsIn(folder).length)));
            chips.append(chip);
        }
        const all = button("dw-recents__all", t("outfits.all_drawers", { count: store().folders.length }), undefined, () => this.tabs?.select(TAB.folders));
        all.append(armoireIcon("arrow"));
        row.replaceChildren(el("p", "dw-kicker", t("outfits.recent")), chips, all);
    }

    private showFolder(folder: string): void {
        if (folder === session.folder) return;
        openFolder(folder);
        this.selected.clear();
        this.lastTicked = null;
        this.redraw?.();
    }

    // ---- Tenues: the chosen outfit ----------------------------------------------------------------

    private renderChosen(column: HTMLElement): void {
        const card = el("div", "dw-chosen__card dw-paper");
        const outfit = this.focusedOutfit();
        if (!outfit) this.confirming = false;
        if (outfit) this.chosenOutfit(card, outfit);
        else {
            card.append(
                el("p", "dw-chosen__none", t("outfits.none_title")),
                el("p", "dw-chosen__text", t(touchOnly() ? "outfits.pick_one_touch" : "outfits.pick_one")),
                button("dw-btn dw-btn--line", t("outfits.open_studio"), "palette", () => this.studio(null)),
                this.padlockRow()
            );
        }
        column.replaceChildren(card, el("p", "dw-chosen__hint", t(touchOnly() ? "outfits.hover_hint_touch" : "outfits.hover_hint")));
    }

    private chosenOutfit(card: HTMLElement, outfit: Outfit): void {
        const row = el("div", "dw-chosen__row");
        row.append(
            el("p", "dw-kicker", t("outfits.chosen")),
            iconButton("dw-round", "pen", t("outfits.rename"), () => void this.afterAsync(rename(outfit))),
            iconButton("dw-round", "copy", t("outfits.copy_code"), () => copyText(outfitShareCode(outfit), t("toasts.code_copied"))),
            iconButton("dw-round dw-round--danger", "trash", t("common.delete"), () => void this.afterAsync(remove([outfit.name])))
        );
        const name = el("h2", "dw-chosen__name", outfit.name);
        const where = el("p", "dw-chosen__where", t("outfits.in_drawer", { folder: folderLabel(outfit.folder ?? MAIN_FOLDER), meta: outfitMeta(outfit) }));
        card.append(row, name, where, el("div", "dw-chosen__rule"));

        const allowed = canDress(this.target);
        if (this.confirming && allowed) card.append(this.confirmBox(outfit));
        else {
            const wearButton = button("dw-btn dw-btn--gold dw-chosen__wear", t("outfits.wear"), "dress", () => this.askWear(outfit.name));
            wearButton.disabled = !allowed;
            card.append(wearButton);
        }

        const count = toggleCount(outfit.name);
        const pair = el("div", "dw-chosen__pair");
        const pieces = button("dw-btn dw-btn--line", count ? t("outfits.options_count", { count }) : t("outfits.options"), "sliders", () => void this.slotOptions(outfit));
        pieces.title = t("outfits.options_hint");
        pair.append(pieces, button("dw-btn dw-btn--line", t("outfits.studio"), "palette", () => this.studio(outfit.name)));
        card.append(pair);
        if (copyChoiceCount(outfit.name)) card.append(button("dw-btn dw-btn--line", t("outfits.filtered_copy"), "save", () => void this.afterAsync(saveFilteredCopy(this.target, outfit))));
        card.append(this.padlockRow(), el("p", "dw-chosen__note", t(allowed ? "outfits.locked_note" : "outfits.no_permission")));
    }

    private confirmBox(outfit: Outfit): HTMLElement {
        const box = el("div", "dw-confirm");
        box.setAttribute("role", "group");
        const question = isOwnCharacter(this.target) ? t("outfits.confirm_own") : t("outfits.confirm_other", { target: CharacterNickname(this.target) });
        box.setAttribute("aria-label", question);
        const count = toggleCount(outfit.name);
        const note = count ? `${t("outfits.confirm_note")} ${t("outfits.confirm_choices", { count })}` : t("outfits.confirm_note");
        const buttons = el("div", "dw-confirm__buttons");
        const cancel = button("dw-btn dw-btn--ghost", t("common.cancel"), undefined, () => {
            this.confirming = false;
            this.redraw?.();
        });
        const ok = button("dw-btn dw-btn--gold", t("outfits.confirm_ok"), undefined, () => this.wear(outfit));
        buttons.append(cancel, ok);
        const pick = el("button", "dw-confirm__pick", t("outfits.confirm_pick"));
        pick.type = "button";
        pick.title = t("outfits.options_hint");
        pick.addEventListener("click", () => void this.slotOptions(outfit, true));
        box.append(el("p", "dw-confirm__ask", question), el("p", "dw-confirm__note", note), pick, buttons);
        queueMicrotask(() => ok.focus({ preventScroll: true }));
        return box;
    }

    private padlockRow(): HTMLElement {
        const row = el("label", "dw-lockrow");
        const select = el("select", "dw-pick");
        const choices = padlockChoices(this.target);
        if (!choices.includes(padlockSession.choice)) padlockSession.choice = "keep";
        for (const choice of choices) {
            const option = el("option", "", padlockName(choice));
            option.value = choice;
            option.selected = choice === padlockSession.choice;
            select.append(option);
        }
        select.addEventListener("change", () => void this.choosePadlock(select.value));
        row.append(armoireIcon("lock"), el("span", "dw-lockrow__label", t("outfits.padlock")), select);
        if (needsSettings(padlockSession.choice)) {
            row.append(iconButton("dw-round", "gear", t("padlocks.settings"), () => void configurePadlock(padlockSession.choice)));
        }
        return row;
    }

    private async choosePadlock(choice: PadlockChoice): Promise<void> {
        const previous = padlockSession.choice;
        padlockSession.choice = choice;
        if (needsSettings(choice) && !(await configurePadlock(choice))) padlockSession.choice = previous;
        this.refresh();
    }

    /** From the wear question (`fromConfirm`), the question stays open after. */
    private async slotOptions(outfit: Outfit, fromConfirm = false): Promise<void> {
        const items = outfitItems(outfit);
        if (!items) {
            toasts.error({ message: t("toasts.outfit_unreadable") });
            return;
        }
        this.confirming = fromConfirm;
        await openSlotOptions(this.target, outfit.name, items as unknown as Record<string, unknown>[]);
        this.refresh();
    }

    private wear(outfit: Outfit): void {
        this.confirming = false;
        if (wear(this.target, outfit)) this.exit();
        else this.refresh();
    }

    // ---- Dossiers: the chest of drawers -----------------------------------------------------------

    private foldersPage(page: HTMLElement): void {
        if (!this.openDrawer || !folderExists(this.openDrawer)) this.openDrawer = folderExists(session.folder) ? session.folder : MAIN_FOLDER;
        const layout = this.pageRoot(page, "dw-drawers-page");
        const commode = this.container({ parent: layout, className: "dw-commode" });
        this.mirror(layout, () => null);

        const total = el("span", "dw-commode__total");
        const head = el("div", "dw-commode__head");
        head.append(
            el("h2", "dw-commode__title", t("folders.commode")),
            total,
            button("dw-btn dw-btn--dark", t("folders.create"), "plus", () => void this.createDrawer())
        );
        const body = el("div", "dw-commode__body");
        const chest = el("div", "dw-chest");
        const drawer = el("div", "dw-drawer");
        drawer.setAttribute("role", "region");
        body.append(chest, drawer);
        commode.append(head, body);

        const search = el("label", "dw-search");
        const input = el("input");
        input.type = "search";
        input.placeholder = t("folders.search");
        input.setAttribute("aria-label", t("folders.search"));
        input.spellcheck = false;
        input.value = this.drawerQuery;
        input.addEventListener("input", () => {
            this.drawerQuery = input.value.trim();
            renderChest();
        });
        search.append(armoireIcon("search"), input);
        const sorts = el("div", "dw-sorts");
        sorts.setAttribute("role", "group");
        sorts.setAttribute("aria-label", t("folders.sort"));
        const sortButtons = SORTS.map((sort) => {
            const option = button("", t(`folders.sort_${sort}`), undefined, () => {
                this.drawerSort = sort;
                sortButtons.forEach((other, index) => other.setAttribute("aria-pressed", String(SORTS[index] === sort)));
                renderChest();
            });
            option.setAttribute("aria-pressed", String(sort === this.drawerSort));
            return option;
        });
        sorts.append(...sortButtons);
        const tools = el("div", "dw-chest__tools");
        tools.append(search, sorts);

        const list = el("div", "dw-chest__list");
        const rail = el("nav", "dw-rail");
        rail.setAttribute("aria-label", t("folders.jump"));
        const inside = el("div", "dw-chest__inside");
        inside.append(list, rail);
        const top = el("div", "dw-chest__top");
        const base = el("div", "dw-chest__base");
        top.setAttribute("aria-hidden", "true");
        base.setAttribute("aria-hidden", "true");
        const frame = el("div", "dw-chest__frame");
        frame.append(top, inside, base);
        chest.append(tools, frame);

        const changed = () => {
            renderChest();
            this.renderDrawer(drawer, changed);
        };
        const renderChest = () => {
            total.textContent = t("folders.total", { drawers: store().folders.length, outfits: store().outfits.length });
            this.renderChest(list, rail, changed);
        };
        changed();
    }

    private sortedDrawers(names: string[]): string[] {
        const sorted = [...names];
        if (this.drawerSort === "az") sorted.sort((a, b) => folderLabel(a).localeCompare(folderLabel(b)));
        if (this.drawerSort === "size") sorted.sort((a, b) => outfitsIn(b).length - outfitsIn(a).length || folderLabel(a).localeCompare(folderLabel(b)));
        if (this.drawerSort === "recent") {
            // Opened this session first, then the newest made.
            const all = store().folders;
            const rank = (folder: string) => {
                const opened = session.recentFolders.indexOf(folder);
                return opened >= 0 ? opened : session.recentFolders.length + (all.length - all.indexOf(folder));
            };
            sorted.sort((a, b) => rank(a) - rank(b));
        }
        return sorted;
    }

    private renderChest(list: HTMLElement, rail: HTMLElement, changed: () => void): void {
        const scroll = list.scrollTop;
        const query = fold(this.drawerQuery);
        const pins = pinnedFolders();
        const found = store().folders.filter((folder) => !query || fold(folderLabel(folder)).includes(query));
        const pinned = query ? [] : [MAIN_FOLDER, ...pins].filter((folder) => found.includes(folder));
        const rest = this.sortedDrawers(found.filter((folder) => !pinned.includes(folder)));
        const anchors = new Map<string, HTMLElement>();
        const lettered = this.drawerSort === "az" && !query;

        const tiles = (folders: string[], withLetters: boolean) => {
            const grid = el("div", "dw-chest__tiles");
            for (const folder of folders) {
                const tile = this.drawerTile(folder, pins.includes(folder), changed);
                const letter = fold(folderLabel(folder)).charAt(0).toUpperCase();
                if (withLetters && letter && !anchors.has(letter)) anchors.set(letter, tile);
                grid.append(tile);
            }
            return grid;
        };
        const children: HTMLElement[] = [];
        if (pinned.length) children.push(el("p", "dw-chest__group", t("folders.pinned")), tiles(pinned, false));
        if (rest.length) children.push(el("p", "dw-chest__group", t(query ? "folders.results" : "folders.all", { count: rest.length })), tiles(rest, lettered));
        if (found.length === 0) {
            const none = el("div", "dw-chest__none");
            none.append(
                el("p", "", t("folders.no_match", { query: this.drawerQuery })),
                button("dw-btn dw-btn--gold", t("folders.create_named", { query: this.drawerQuery }), "plus", () => void this.createDrawer(this.drawerQuery))
            );
            children.push(none);
        }
        list.replaceChildren(...children);
        list.scrollTop = scroll;

        rail.hidden = anchors.size < 2;
        rail.replaceChildren(...[...anchors].map(([letter, tile]) => {
            const jump = button("", letter, undefined, () => {
                list.scrollTop = Math.max(0, tile.offsetTop - tile.offsetHeight * 0.9);
            });
            jump.setAttribute("aria-label", t("folders.letter", { letter }));
            return jump;
        }));
    }

    private drawerTile(folder: string, pinned: boolean, changed: () => void): HTMLElement {
        const tile = el("button", "dw-tile");
        tile.type = "button";
        tile.setAttribute("aria-pressed", String(folder === this.openDrawer));
        tile.title = folderLabel(folder);
        const count = el("span", "dw-tile__count");
        if (folder === MAIN_FOLDER) count.append(this.mark("lock", t("folders.default")));
        if (pinned) count.append(this.mark("pin", t("folders.pinned_mark"), true));
        count.append(el("span", "", countText(outfitsIn(folder).length)));
        const texts = el("span", "dw-tile__texts");
        texts.append(el("span", "dw-tile__name", folderLabel(folder)), count);
        const knob = el("span", "dw-tile__knob");
        knob.setAttribute("aria-hidden", "true");
        tile.append(texts, knob);
        tile.addEventListener("click", () => {
            this.openDrawer = folder;
            changed();
        });
        tile.addEventListener("dblclick", () => this.openInRack(folder));
        return tile;
    }

    private mark(glyph: ArmoireIcon, label: string, filled = false): SVGElement {
        const svg = armoireIcon(glyph, filled);
        svg.removeAttribute("aria-hidden");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", label);
        return svg;
    }

    private renderDrawer(panel: HTMLElement, changed: () => void): void {
        const folder = this.openDrawer && folderExists(this.openDrawer) ? this.openDrawer : MAIN_FOLDER;
        this.openDrawer = folder;
        const outfits = outfitsIn(folder);
        const isMain = folder === MAIN_FOLDER;
        panel.setAttribute("aria-label", t("folders.open_drawer"));

        const texts = el("div");
        texts.append(
            el("p", "dw-kicker", t("folders.open_drawer")),
            el("h3", "dw-drawer__name", folderLabel(folder)),
            el("p", "dw-drawer__count", isMain ? `${countText(outfits.length)} · ${t("folders.default_note")}` : countText(outfits.length))
        );
        const actions = el("div", "dw-drawer__actions");
        const open = button("dw-btn dw-btn--gold", t("folders.open_in_rack"), undefined, () => this.openInRack(folder));
        open.append(armoireIcon("arrow"));
        actions.append(open);
        if (isMain) actions.append(iconButton("dw-square dw-square--dark", "pen", t("folders.rename"), () => void this.renameMainDrawer(changed)));
        else {
            const pinned = pinnedFolders().includes(folder);
            const pin = iconButton(`dw-square ${pinned ? "dw-square--pinned" : "dw-square--dark"}`, "pin", t(pinned ? "folders.unpin" : "folders.pin"), () => {
                if (guarded(() => setPinned(folder, !pinned)) === null) return;
                changed();
            });
            pin.setAttribute("aria-pressed", String(pinned));
            actions.append(
                pin,
                iconButton("dw-square dw-square--dark", "pen", t("folders.rename"), () => void this.renameDrawer(folder, changed)),
                iconButton("dw-square dw-square--dark dw-square--rose", "trash", t("folders.delete"), () => this.deleteDrawer(folder, changed))
            );
        }
        const head = el("div", "dw-drawer__head");
        head.append(texts, actions);

        window.clearTimeout(this.metaTimer);
        this.metaQueue = [];
        let content: HTMLElement;
        if (outfits.length) {
            content = el("div", "dw-drawer__list");
            for (const outfit of outfits) {
                const slip = el("button", "dw-slip");
                slip.type = "button";
                slip.title = outfit.name;
                const meta = el("span", "dw-slip__meta");
                slip.append(el("span", "dw-slip__name", outfit.name), meta);
                slip.addEventListener("click", () => {
                    session.focused = outfit.name;
                    this.openInRack(folder);
                });
                this.metaQueue.push([meta, outfit]);
                content.append(slip);
            }
        } else {
            content = el("div", "dw-drawer__empty");
            content.append(armoireIcon("drawers"), el("p", "dw-drawer__empty-title", t("folders.empty_title")), el("p", "dw-drawer__empty-text", t("folders.empty_text")));
        }
        panel.replaceChildren(head, content);
        this.fillMeta();
    }

    private openInRack(folder: string): void {
        openFolder(folder);
        this.selected.clear();
        this.query = "";
        this.tabs?.select(TAB.outfits);
    }

    private async createDrawer(suggested = ""): Promise<void> {
        const name = await askName(t("dialogs.folder_name"), "folder", { value: suggested, taken: drawerNameTaken });
        if (!name || guarded(() => createFolder(name)) === null) return;
        toasts.success({ message: t("toasts.folder_created", { folder: name }) });
        this.openDrawer = name;
        this.drawerQuery = "";
        this.reloadPage();
    }

    private async renameDrawer(folder: string, changed: () => void): Promise<void> {
        const taken = (name: string) => (name === folder ? t("names.unchanged") : drawerNameTaken(name));
        const name = await askName(t("dialogs.rename_folder", { folder }), "folder", { value: folder, taken });
        if (!name || guarded(() => renameFolder(folder, name)) === null) return;
        toasts.success({ message: t("toasts.folder_renamed", { folder: name }) });
        this.openDrawer = name;
        changed();
    }

    /** Only the shown name changes: the default drawer stays first, and its outfits keep their folder. Its usual name brings the default back. */
    private async renameMainDrawer(changed: () => void): Promise<void> {
        const current = folderLabel(MAIN_FOLDER);
        const usual = new Set([MAIN_FOLDER, t("folders.main")].map((name) => name.toLowerCase()));
        const isUsual = (name: string) => usual.has(name.toLowerCase());
        const taken = (name: string) => (name === current ? t("names.unchanged") : !isUsual(name) && folderExists(name) ? t("names.folder_exists") : null);
        const message = t("dialogs.rename_main", { main: t("folders.main"), folder: current });
        const name = await askName(message, "folder", { value: current, taken, allowReserved: true });
        if (!name || guarded(() => setMainFolderName(isUsual(name) ? null : name)) === null) return;
        toasts.success({ message: t("toasts.folder_renamed", { folder: folderLabel(MAIN_FOLDER) }) });
        changed();
    }

    private deleteDrawer(folder: string, changed: () => void): void {
        if (outfitsIn(folder).length > 0) {
            toasts.error({ message: t("toasts.folder_not_empty") });
            return;
        }
        if (!guarded(() => deleteFolder(folder))) return;
        toasts.success({ message: t("toasts.folder_deleted", { folder }) });
        this.openDrawer = MAIN_FOLDER;
        changed();
    }

    /** Rebuilds the open page, its search box included. */
    private reloadPage(): void {
        const page = this.page;
        this.tabs?.select(page === TAB.outfits ? TAB.folders : TAB.outfits);
        this.tabs?.select(page);
    }

    // ---- Sauvegarde & Réglages: the chest and the settings ----------------------------------------

    /** The chest (backups) and the settings, one above the other, sharing the height. */
    private vaultPage(page: HTMLElement): void {
        const layout = this.pageRoot(page, "dw-vault-page");
        const column = this.container({ parent: layout, className: "dw-vault-col" });
        this.mirror(layout, () => null);
        this.backupCard(column);
        this.settingsCard(column);
    }

    private backupCard(column: HTMLElement): void {
        const vault = this.card(column, "chest", t("backup.title"), t("backup.intro"));
        vault.append(
            this.cell("save", t("backup.save"), t("backup.save_hint"), button("dw-btn dw-btn--gold", t("backup.save_button"), undefined, () => backupToFile())),
            this.cell("restore", t("backup.restore"), t("backup.restore_hint"), button("dw-btn dw-btn--line", t("backup.restore_button"), undefined, () => void this.afterAsync(restoreFromFile()))),
            this.cell("importCode", t("backup.import_bcom"), t("backup.import_bcom_hint"), button("dw-btn dw-btn--line", t("backup.import_button"), undefined, () => void this.afterAsync(importBcomAgain()))),
            this.cell("trash", t("backup.delete_all"), t("backup.delete_all_hint"), button("dw-btn dw-btn--danger", t("backup.delete_button"), undefined, () => void this.deleteAll()), true)
        );
    }

    private settingsCard(column: HTMLElement): void {
        const settings = this.card(column, "gear", t("settings.title"), t("settings.intro"));
        const language = el("div", "dw-cell");
        language.append(el("p", "dw-cell__title", t("settings.language")));
        const items = [{ label: t("settings.language_auto"), value: "" }, ...LANGUAGES.map((entry) => ({ label: entry.name, value: entry.code }))];
        this.segmented({ parent: language, items, value: store().settings.language ?? "", label: t("settings.language"), onChange: (value) => this.setLanguage(value) });

        const used = store().outfits.length;
        const gauge = el("p", "dw-gauge", String(used));
        gauge.append(el("span", "", ` ${t("settings.storage_max", { max: LIMITS.outfits })}`));
        const meter = el("div", "dw-meter");
        meter.setAttribute("role", "meter");
        meter.setAttribute("aria-label", t("settings.storage"));
        meter.setAttribute("aria-valuemin", "0");
        meter.setAttribute("aria-valuemax", String(LIMITS.outfits));
        meter.setAttribute("aria-valuenow", String(used));
        const fill = el("div", "dw-meter__fill");
        fill.style.width = `${Math.min(100, (used / LIMITS.outfits) * 100)}%`;
        meter.append(fill);
        const storage = el("div", "dw-cell");
        storage.append(
            el("p", "dw-cell__title", t("settings.storage")),
            gauge,
            meter,
            el("p", "dw-cell__strong", t("settings.storage_details", { drawers: store().folders.length, size: (storedSize() / 1024).toFixed(1) })),
            el("p", "dw-cell__text", t("settings.storage_hint"))
        );

        const about = el("div", "dw-cell");
        about.append(
            el("p", "dw-cell__title", t("settings.about")),
            el("p", "dw-cell__version", t("settings.version", { version: MOD_VERSION })),
            el("p", "dw-cell__text", t("settings.credits")),
            el("p", "dw-cell__text", t("settings.licenses"))
        );
        settings.append(language, storage, about);
    }

    /** A parchment card with a wooden title band; returns where its cells go. */
    private card(parent: HTMLElement, glyph: ArmoireIcon, title: string, intro: string): HTMLElement {
        const card = el("section", "dw-vault dw-paper");
        card.setAttribute("aria-label", title);
        const texts = el("div");
        texts.append(el("h2", "dw-vault__title", title), el("p", "dw-vault__intro", intro));
        const head = el("div", "dw-vault__head");
        head.append(armoireIcon(glyph), texts);
        const cells = el("div", "dw-vault__cells");
        card.append(head, cells);
        parent.append(card);
        return cells;
    }

    private cell(glyph: ArmoireIcon, title: string, text: string, action: HTMLElement, danger = false): HTMLElement {
        const cell = el("div", `dw-cell${danger ? " dw-cell--danger" : ""}`);
        const badge = el("span", "dw-cell__badge");
        badge.append(armoireIcon(glyph));
        cell.append(badge, el("p", "dw-cell__title", title), el("p", "dw-cell__text", text), el("div", "dw-cell__spacer"), action);
        return cell;
    }

    private setLanguage(code: string): void {
        const language = code || undefined;
        if (guarded(() => commit((data) => {
            data.settings.language = language;
        })) === null) return;
        setLanguage(language);
        this.unload();
        this.load();
    }
}
