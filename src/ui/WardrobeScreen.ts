import { LIMITS, MAIN_FOLDER, MOD_NAME } from "@/config";
import { setLanguage, t } from "@/i18n";
import { el, Screen } from "@/sdk/ui/screen";
import { commit, store, type Outfit } from "@/storage/store";
import { findOutfit, folderExists, moveWithinFolder, outfitsIn } from "@/outfits/library";
import { openFolder, session } from "@/outfits/session";
import { isOwnCharacter } from "@/outfits/apply";
import { copyText, currentShareCode, deleteAll, folderLabel, guarded, importOutfit, saveCurrent } from "./actions";
import { armoireIcon, hangerHook } from "./armoireIcons";
import { ensureArmoireStyles } from "./armoireStyles";
import { invalidatePreview } from "./preview";
import { ChosenCard, focusedOutfit } from "./wardrobe/chosen";
import { DrawerList } from "./wardrobe/drawers";
import { MetaFiller } from "./wardrobe/meta";
import { buildMirror } from "./wardrobe/mirror";
import { OutfitSelection, renderBulk } from "./wardrobe/selection";
import { buildVault } from "./wardrobe/vault";
import { button, fold, iconButton, matches } from "./wardrobe/widgets";

/** Scrolling past hangers must not rebuild the preview for each one. */
const HOVER_DELAY = 120;
/** Below this canvas height (CSS px: phones, small tablets), the armoire's text is larger and the layout compact. */
const COMPACT_HEIGHT = 600;
const COMPACT_TEXT = 1.4;

export class WardrobeScreen extends Screen {
    /** As typed; the search covers every drawer. */
    private query = "";
    private searchInput: HTMLInputElement | null = null;
    private page = 0;
    private reordering = false;
    private selectButton: HTMLButtonElement | null = null;
    private readonly selection = new OutfitSelection();
    private hovered: string | null = null;
    private hoverTimer: number | undefined;
    /** Folder and search the rack shows: its scroll is kept while they stay the same. */
    private rackView = "";
    /** Resolved on hover and focus changes, not every frame (reading the store checks localStorage). */
    private shown: Outfit | null = null;
    private redraw: (() => void) | null = null;
    private readonly meta = new MetaFiller();
    private readonly chosen: ChosenCard;
    private readonly drawers: DrawerList;

    public constructor(private readonly target: Character, private readonly leave: () => void, private readonly studio: (outfit: string | null) => void) {
        super();
        this.chosen = new ChosenCard({
            target,
            studio: (outfit) => this.studio(outfit),
            refresh: () => this.refresh(),
            redraw: () => this.redraw?.(),
            exit: () => this.exit()
        });
        this.drawers = new DrawerList({
            show: (folder) => this.showFolder(folder),
            redraw: () => this.redraw?.()
        });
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
        this.nav({
            tabs: true,
            items: [
                { label: t("nav.wardrobe"), icon: armoireIcon("hanger"), load: (page) => this.wardrobePage(page) },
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

    private updateShown(): void {
        this.shown = (this.hovered ? findOutfit(this.hovered) : null) ?? focusedOutfit();
    }

    private pageRoot(page: HTMLElement, className: string): HTMLDivElement {
        page.classList.add("dw-main--fill");
        this.onDispose(() => page.classList.remove("dw-main--fill"));
        return this.container({ parent: page, className });
    }

    private mirror(parent: HTMLElement, look: () => Outfit | null): void {
        const section = this.container({ parent, className: "dw-mirror" });
        buildMirror(section, this.target, look, (refresh) => this.onRefresh(refresh));
    }

    // ---- Garde-robe: the drawers, the rack, the chosen outfit ------------------------------------

    private wardrobePage(page: HTMLElement): void {
        if (!folderExists(session.folder)) session.folder = MAIN_FOLDER;
        const layout = this.pageRoot(page, "dw-wardrobe");
        const drawers = this.container({ parent: layout, className: "dw-drawers" });
        drawers.setAttribute("role", "region");
        drawers.setAttribute("aria-label", t("folders.title"));
        this.drawers.build(drawers);
        const rack = this.container({ parent: layout, className: "dw-rack" });
        rack.setAttribute("role", "region");
        rack.setAttribute("aria-label", t("outfits.rack"));
        const tools = el("div", "dw-rack__tools");
        const head = el("div", "dw-rack__head");
        const rod = el("div", "dw-rack__rod");
        rod.setAttribute("aria-hidden", "true");
        const grid = el("div", "dw-rack__grid");
        const bulk = el("div", "dw-rack__bulk");
        rack.append(tools, head, rod, grid, bulk);

        const chosen = this.container({ parent: layout, className: "dw-chosen" });
        chosen.setAttribute("role", "region");
        chosen.setAttribute("aria-label", t("outfits.chosen"));
        this.mirror(layout, () => this.shown);

        this.toolbar(tools);
        this.redraw = () => {
            this.drawers.render(this.query);
            this.renderRack(head, grid);
            this.selectButton?.setAttribute("aria-pressed", String(this.selection.selecting));
            renderBulk(bulk, this.selection, {
                redraw: () => this.redraw?.(),
                refresh: () => this.refresh(),
                setSelecting: (on) => this.setSelecting(on)
            });
            this.chosen.render(chosen);
            this.updateShown();
        };
        this.onDispose(() => {
            window.clearTimeout(this.hoverTimer);
            this.meta.reset();
            this.redraw = null;
            this.hovered = null;
            this.shown = null;
            this.chosen.confirming = false;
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
            this.query = input.value.trim();
            this.redraw?.();
        });
        this.searchInput = input;
        search.append(armoireIcon("search"), input);
        const reorder = iconButton("dw-square dw-square--plain", "reorder", t("outfits.reorder"), () => {
            this.reordering = !this.reordering;
            reorder.setAttribute("aria-pressed", String(this.reordering));
            this.redraw?.();
        });
        reorder.setAttribute("aria-pressed", String(this.reordering));
        const select = iconButton("dw-square dw-square--plain", "check", t("outfits.selecting"), () => this.setSelecting(!this.selection.selecting));
        select.setAttribute("aria-pressed", String(this.selection.selecting));
        this.selectButton = select;
        parent.append(save, importButton, exportButton, search, select, reorder);
    }

    /** Leaving selection mode unticks everything. */
    private setSelecting(on: boolean): void {
        this.selection.setSelecting(on);
        this.redraw?.();
    }

    private async deleteAll(): Promise<void> {
        if (await deleteAll()) this.selection.selected.clear();
        this.refresh();
    }

    private async afterAsync(action: Promise<unknown>): Promise<void> {
        await action;
        this.refresh();
    }

    private async saveCurrent(): Promise<void> {
        const name = await saveCurrent(this.target);
        if (name) {
            session.focused = name;
            this.clearSearch();
        }
        this.chosen.confirming = false;
        this.refresh();
    }

    private renderRack(head: HTMLElement, grid: HTMLElement): void {
        const view = `${session.folder}\u0000${this.query}`;
        const top = view === this.rackView ? grid.scrollTop : 0;
        this.rackView = view;

        const query = fold(this.query);
        const shown = query ? store().outfits.filter((outfit) => matches(outfit, query)) : outfitsIn(session.folder);
        const title = el("h2", "dw-rack__title", query ? t("outfits.results", { query: this.query }) : folderLabel(session.folder));
        title.title = title.textContent ?? "";
        // The limit is for the whole wardrobe, so that count is too.
        const count = el("span", "dw-rack__count", t(query ? "outfits.results_count" : "outfits.rack_count", { here: shown.length, total: store().outfits.length, max: LIMITS.outfits }));
        head.classList.toggle("dw-rack__head--search", !!query);
        head.replaceChildren(title);
        if (!query) head.append(this.drawers.picker(), this.drawers.actions(session.folder));
        head.append(count);

        this.meta.reset();
        this.selection.shownNames = shown.map((outfit) => outfit.name);
        grid.replaceChildren(...shown.map((outfit, index) => this.hanger(outfit, index, shown.length)));
        if (shown.length === 0) {
            const empty = el("div", "dw-rack__empty");
            empty.append(el("p", "dw-rack__empty-title", t(query ? "outfits.no_match" : "folders.empty_title")));
            if (!query) empty.append(el("p", "", t("folders.empty_text")));
            grid.append(empty);
        }
        grid.scrollTop = top;
        this.meta.fill();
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
        const ticked = this.selection.selected.has(outfit.name);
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
        if (this.query) paper.append(el("span", "dw-hanger__where", folderLabel(outfit.folder ?? MAIN_FOLDER)));
        card.append(hangerHook(), paper);
        this.meta.push(meta, outfit);
        // In selection mode, or while some are ticked, a click ticks (shift: the whole range); otherwise it shows the outfit.
        card.addEventListener("click", (event) => (this.selection.selecting || this.selection.selected.size > 0 ? this.toggleSelected(outfit.name, event.shiftKey) : this.focusOutfit(outfit.name)));
        card.addEventListener("dblclick", () => !this.selection.selecting && this.chosen.askWear(outfit.name));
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

    private toggleSelected(name: string, range = false): void {
        this.selection.toggle(name, range);
        this.redraw?.();
    }

    private focusOutfit(name: string): void {
        session.focused = name;
        this.chosen.confirming = false;
        this.refresh();
    }

    private showFolder(folder: string): void {
        openFolder(folder);
        this.clearSearch();
        this.selection.selected.clear();
        this.selection.lastTicked = null;
        this.redraw?.();
    }

    private clearSearch(): void {
        this.query = "";
        if (this.searchInput) this.searchInput.value = "";
    }

    // ---- Sauvegarde & Réglages: the chest and the settings ----------------------------------------

    private vaultPage(page: HTMLElement): void {
        const layout = this.pageRoot(page, "dw-vault-page");
        const column = this.container({ parent: layout, className: "dw-vault-col" });
        this.mirror(layout, () => null);
        buildVault(column, {
            refresh: () => this.refresh(),
            deleteAll: () => void this.deleteAll(),
            segmented: (options) => this.segmented(options),
            setLanguage: (code) => this.setLanguage(code)
        });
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
