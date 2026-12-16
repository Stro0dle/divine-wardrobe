import { LIMITS, MAIN_FOLDER, MOD_NAME } from "@/config";
import { setLanguage, t } from "@/i18n";
import { el, Screen, type NavHandle } from "@/sdk/ui/screen";
import { commit, store, type Outfit } from "@/storage/store";
import { findOutfit, folderExists, moveWithinFolder, outfitsIn } from "@/outfits/library";
import { openFolder, session } from "@/outfits/session";
import { isOwnCharacter } from "@/outfits/apply";
import { copyText, currentShareCode, deleteAll, folderLabel, guarded, importOutfit, saveCurrent } from "./actions";
import { armoireIcon, hangerHook } from "./armoireIcons";
import { ensureArmoireStyles } from "./armoireStyles";
import { invalidatePreview } from "./preview";
import { ChosenCard, focusedOutfit } from "./wardrobe/chosen";
import { DrawerChest } from "./wardrobe/drawers";
import { MetaFiller } from "./wardrobe/meta";
import { buildMirror } from "./wardrobe/mirror";
import { renderRecents } from "./wardrobe/recents";
import { OutfitSelection, renderBulk } from "./wardrobe/selection";
import { buildVault } from "./wardrobe/vault";
import { button, fold, iconButton, matches } from "./wardrobe/widgets";

/** Scrolling past hangers must not rebuild the preview for each one. */
const HOVER_DELAY = 120;
/** Below this canvas height (CSS px: phones, small tablets), the armoire's text is larger and the layout compact. */
const COMPACT_HEIGHT = 600;
const COMPACT_TEXT = 1.4;

const TAB = { outfits: 0, folders: 1, vault: 2 } as const;

export class WardrobeScreen extends Screen {
    private query = "";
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
    private page: number = TAB.outfits;
    private tabs: NavHandle | null = null;
    private readonly meta = new MetaFiller();
    private readonly chosen: ChosenCard;
    private readonly drawers: DrawerChest;

    public constructor(private readonly target: Character, private readonly leave: () => void, private readonly studio: (outfit: string | null) => void) {
        super();
        this.chosen = new ChosenCard({
            target,
            studio: (outfit) => this.studio(outfit),
            refresh: () => this.refresh(),
            redraw: () => this.redraw?.(),
            exit: () => this.exit()
        });
        this.drawers = new DrawerChest({
            meta: this.meta,
            openInRack: (folder) => this.openInRack(folder),
            reloadPage: () => this.reloadPage()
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

    private reloadPage(): void {
        const page = this.page;
        this.tabs?.select(page === TAB.outfits ? TAB.folders : TAB.outfits);
        this.tabs?.select(page);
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
            this.selectButton?.setAttribute("aria-pressed", String(this.selection.selecting));
            renderBulk(bulk, this.selection, {
                redraw: () => this.redraw?.(),
                refresh: () => this.refresh(),
                setSelecting: (on) => this.setSelecting(on)
            });
            renderRecents(recents, (folder) => this.showFolder(folder), () => this.tabs?.select(TAB.folders));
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
        const select = iconButton("dw-square dw-square--plain", "check", t("outfits.selecting"), () => this.setSelecting(!this.selection.selecting));
        select.setAttribute("aria-pressed", String(this.selection.selecting));
        this.selectButton = select;
        const empty = iconButton("dw-square dw-square--plain dw-square--rose", "trash", t("outfits.delete_all"), () => void this.deleteAll());
        parent.append(save, importButton, exportButton, search, select, reorder, empty);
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
        if (name) session.focused = name;
        this.chosen.confirming = false;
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

        this.meta.reset();
        const shown = outfits.filter((outfit) => matches(outfit, this.query));
        this.selection.shownNames = shown.map((outfit) => outfit.name);
        grid.replaceChildren(...shown.map((outfit, index) => this.hanger(outfit, index, shown.length)));
        if (shown.length === 0) grid.append(el("p", "dw-rack__empty", t(this.query ? "outfits.no_match" : "outfits.empty")));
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
        session.focused = session.focused === name ? null : name;
        this.chosen.confirming = false;
        this.refresh();
    }

    private showFolder(folder: string): void {
        if (folder === session.folder) return;
        openFolder(folder);
        this.selection.selected.clear();
        this.selection.lastTicked = null;
        this.redraw?.();
    }

    // ---- Dossiers: the chest of drawers -----------------------------------------------------------

    private foldersPage(page: HTMLElement): void {
        this.drawers.prepare();
        const layout = this.pageRoot(page, "dw-drawers-page");
        const commode = this.container({ parent: layout, className: "dw-commode" });
        this.mirror(layout, () => null);
        this.drawers.build(commode);
    }

    private openInRack(folder: string): void {
        openFolder(folder);
        this.selection.selected.clear();
        this.query = "";
        this.tabs?.select(TAB.outfits);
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
