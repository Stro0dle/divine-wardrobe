import { faArrowDown, faArrowLeft, faArrowUp, faArrowsUpDown, faBoxArchive, faCheck, faCopy, faFileExport, faFileImport, faFloppyDisk, faFolder, faFolderOpen, faFolderPlus, faGear, faLock, faPalette, faPen, faScissors, faShirt, faSliders, faTrashCan, faXmark } from "@fortawesome/free-solid-svg-icons";
import { LIMITS, MAIN_FOLDER, MOD_NAME, MOD_VERSION } from "@/config";
import { LANGUAGES, setLanguage, t } from "@/i18n";
import { icon } from "@/sdk/ui/icons";
import { el, Screen, TINT } from "@/sdk/ui/screen";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/sdk/ui/layout";
import { toasts } from "@/sdk/ui/toasts";
import { commit, outfitItems, store, storedSize, type Outfit } from "@/storage/store";
import { createFolder, deleteFolder, findOutfit, folderExists, moveOutfits, moveWithinFolder, outfitsIn, renameFolder, subfolders } from "@/outfits/library";
import { needsSettings, padlockChoices, padlockSession, type PadlockChoice } from "@/outfits/padlocks";
import { session, toggleCount } from "@/outfits/session";
import { askName, backupToFile, canDress, confirmWear, copyText, currentShareCode, deleteAll, folderLabel, guarded, importBcomAgain, importOutfit, outfitShareCode, remove, rename, restoreFromFile, saveCurrent, saveFilteredCopy, wear } from "./actions";
import { configurePadlock, padlockName } from "./padlockDialog";
import { drawPreview, invalidatePreview } from "./preview";
import { openSlotOptions } from "./slotOptions";

interface CanvasRect { x: number; y: number; width: number; height: number }

const DEFAULT_STAGE: CanvasRect = { x: 1420, y: 110, width: 540, height: 860 };

function canvasRectOf(element: HTMLElement): CanvasRect | null {
    const canvas = typeof MainCanvas !== "undefined" ? MainCanvas?.canvas?.getBoundingClientRect() : undefined;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
    const box = element.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return null;
    const sx = CANVAS_WIDTH / canvas.width;
    const sy = CANVAS_HEIGHT / canvas.height;
    return { x: (box.left - canvas.left) * sx, y: (box.top - canvas.top) * sy, width: box.width * sx, height: box.height * sy };
}

/** Fits a character (500 x 1000 units at zoom 1) inside `stage`. */
function previewIn(stage: CanvasRect): { x: number; y: number; zoom: number } {
    const zoom = Math.min(1, (stage.height - 20) / 1000, (stage.width - 10) / 500);
    return { x: stage.x + (stage.width - 500 * zoom) / 2, y: stage.y + 10, zoom };
}

function iconButton(glyph: Parameters<typeof icon>[0], label: string, onClick: () => void, className = ""): HTMLButtonElement {
    const button = el("button", `dw-iconbtn dw-iconbtn--small ${className}`.trim());
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(icon(glyph));
    button.addEventListener("click", (event) => {
        event.stopPropagation();
        onClick();
    });
    return button;
}

const matches = (outfit: Outfit, query: string) => !query || outfit.name.toLowerCase().includes(query);

/** Scrolling past rows must not rebuild the preview for each one. */
const HOVER_DELAY = 120;

export class WardrobeScreen extends Screen {
    private query = "";
    private reordering = false;
    private readonly selected = new Set<string>();
    private hovered: string | null = null;
    private hoverTimer: number | undefined;
    /** Folder and search the list shows: its scroll is kept while they stay the same. */
    private listView = "";
    /** Resolved on hover and focus changes, not every frame (reading the store checks localStorage). */
    private shown: Outfit | null = null;
    private redraw: (() => void) | null = null;
    private page = 0;

    public constructor(private readonly target: Character, private readonly leave: () => void, private readonly studio: (outfit: string | null) => void) {
        super();
    }

    public get title(): string {
        return MOD_NAME;
    }

    protected override get subtitle(): string {
        return this.target.IsPlayer() ? "" : t("wardrobe.dressing", { name: CharacterNickname(this.target) });
    }

    protected override onLoad(): void {
        this.nav({
            items: [
                { label: t("nav.outfits"), icon: icon(faShirt), tint: TINT.bronze, load: (page) => this.outfitsPage(page) },
                { label: t("nav.folders"), icon: icon(faFolder), tint: TINT.orange, load: (page) => this.foldersPage(page) },
                { label: t("nav.backup"), icon: icon(faBoxArchive), tint: TINT.blue, load: (page) => this.backupPage(page) },
                { label: t("nav.settings"), icon: icon(faGear), tint: TINT.gray, load: (page) => this.settingsPage(page) }
            ],
            initial: this.page,
            onSelect: (index) => {
                this.page = index;
            },
            note: `v${MOD_VERSION}`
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

    private outfitsPage(page: HTMLElement): void {
        page.classList.add("dw-main--fill");
        this.onDispose(() => page.classList.remove("dw-main--fill"));
        if (!folderExists(session.folder)) session.folder = MAIN_FOLDER;

        const layout = this.container({ parent: page, className: "dw-wardrobe" });
        const left = this.container({ parent: layout, className: "dw-wardrobe__side" });
        const toolbar = this.container({ parent: left, className: "dw-toolbar" });
        const list = this.section({ parent: left, className: "dw-wardrobe__list" });
        const bulk = this.container({ parent: left, className: "dw-bulk" });
        const focus = this.section({ parent: left, className: "dw-focus" });
        const stage = this.container({ parent: layout, className: "dw-stage" });

        this.toolbar(toolbar);
        this.redraw = () => {
            this.renderList(list);
            this.renderBulk(bulk);
            this.renderFocus(focus);
            this.updateShown();
        };
        this.onDispose(() => {
            window.clearTimeout(this.hoverTimer);
            this.redraw = null;
            this.hovered = null;
            this.shown = null;
        });
        this.redraw();

        this.onRefresh(() => {
            const rect = canvasRectOf(stage) ?? DEFAULT_STAGE;
            const { x, y, zoom } = previewIn(rect);
            drawPreview(this.target, this.shown, x, y, zoom);
        });
    }

    private toolbar(parent: HTMLElement): void {
        this.button({ parent, text: t("outfits.save_current"), icon: icon(faFloppyDisk), variant: "primary", onClick: () => void this.saveCurrent() });
        this.button({ parent, icon: icon(faFileImport), tooltip: { text: t("outfits.import_code"), side: "bottom" }, onClick: () => void this.afterAsync(importOutfit()) });
        this.button({ parent, icon: icon(faFileExport), tooltip: { text: t("outfits.copy_current"), side: "bottom" }, onClick: () => copyText(currentShareCode(this.target), t("toasts.code_copied")) });
        this.input({
            parent,
            className: "dw-toolbar__search",
            placeholder: t("outfits.search"),
            value: this.query,
            onInput: (value) => {
                this.query = value.trim().toLowerCase();
                this.redraw?.();
            }
        });
        this.button({
            parent,
            icon: icon(faArrowsUpDown),
            tooltip: { text: t("outfits.reorder"), side: "bottom" },
            variant: "ghost",
            className: "dw-toolbar__reorder",
            onClick: () => {
                this.reordering = !this.reordering;
                this.redraw?.();
            }
        });
        this.button({
            parent,
            icon: icon(faTrashCan),
            tooltip: { text: t("outfits.delete_all"), side: "bottom" },
            variant: "ghost",
            className: "dw-toolbar__danger",
            onClick: () => void this.deleteAll()
        });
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
        this.refresh();
    }

    private renderList(body: HTMLElement): void {
        const view = `${session.folder}\u0000${this.query}`;
        const top = view === this.listView ? body.querySelector(".dw-list")?.scrollTop ?? 0 : 0;
        this.listView = view;
        body.replaceChildren();
        const head = el("div", "dw-list-head");
        head.append(el("span", "dw-list-head__title", folderLabel(session.folder)));
        const outfits = outfitsIn(session.folder);
        // The limit is for the whole wardrobe, so the count is too.
        const count = el("span", "dw-list-head__count", t("outfits.count", { count: store().outfits.length, max: LIMITS.outfits }));
        count.title = t("outfits.count_hint");
        head.append(count);
        const scroller = el("div", "dw-list");
        body.append(head, scroller);

        const folders = this.folderRows();
        scroller.append(...folders);
        const shown = outfits.filter((outfit) => matches(outfit, this.query));
        shown.forEach((outfit, index) => scroller.append(this.outfitRow(outfit, index, shown.length)));
        // Subfolders alone are not an empty list.
        if (shown.length === 0 && !(session.folder === MAIN_FOLDER && folders.length > 0)) scroller.append(el("p", "dw-empty", t(this.query ? "outfits.no_match" : "outfits.empty")));
        scroller.scrollTop = top;
    }

    private setHovered(name: string | null): void {
        window.clearTimeout(this.hoverTimer);
        this.hoverTimer = window.setTimeout(() => {
            this.hovered = name;
            this.updateShown();
        }, name ? HOVER_DELAY : 0);
    }

    private folderRows(): HTMLElement[] {
        if (this.query) return [];
        if (session.folder !== MAIN_FOLDER) return [this.folderRow(t("folders.back"), faArrowLeft, MAIN_FOLDER)];
        return subfolders().map((folder) => this.folderRow(folder, faFolder, folder, outfitsIn(folder).length));
    }

    private folderRow(label: string, glyph: Parameters<typeof icon>[0], folder: string, count?: number): HTMLElement {
        const row = el("button", "dw-list-row dw-list-row--folder");
        row.type = "button";
        row.append(icon(glyph), el("span", "dw-list-row__name", label));
        if (count !== undefined) row.append(el("span", "dw-list-row__meta", String(count)));
        row.addEventListener("click", () => {
            session.folder = folder;
            this.selected.clear();
            this.redraw?.();
        });
        return row;
    }

    private outfitRow(outfit: Outfit, index: number, total: number): HTMLElement {
        const row = el("div", "dw-list-row");
        row.tabIndex = 0;
        if (session.focused === outfit.name) row.classList.add("dw-list-row--focused");
        if (this.selected.has(outfit.name)) row.classList.add("dw-list-row--selected");

        const tick = el("button", "dw-tick");
        tick.type = "button";
        tick.setAttribute("aria-label", t("outfits.select"));
        tick.title = t("outfits.select");
        tick.append(icon(faCheck));
        tick.addEventListener("click", (event) => {
            event.stopPropagation();
            this.toggleSelected(outfit.name);
        });

        const name = el("span", "dw-list-row__name", outfit.name);
        name.title = outfit.name;
        row.append(tick);
        if (outfit.isHairOnly) row.append(icon(faScissors));
        row.append(name, this.rowActions(outfit, index, total));

        // While some are ticked, a click ticks too; otherwise it shows the outfit.
        row.addEventListener("click", () => (this.selected.size > 0 ? this.toggleSelected(outfit.name) : this.focusOutfit(outfit.name)));
        row.addEventListener("dblclick", () => void this.wear(outfit));
        row.addEventListener("keydown", (event) => {
            if (event.key === "Enter") this.focusOutfit(outfit.name);
        });
        row.addEventListener("mouseenter", () => this.setHovered(outfit.name));
        row.addEventListener("mouseleave", () => this.setHovered(null));
        return row;
    }

    private rowActions(outfit: Outfit, index: number, total: number): HTMLElement {
        const actions = el("span", "dw-list-row__actions");
        if (this.reordering && !this.query) {
            const up = iconButton(faArrowUp, t("outfits.move_up"), () => this.move(outfit.name, -1));
            const down = iconButton(faArrowDown, t("outfits.move_down"), () => this.move(outfit.name, 1));
            up.disabled = index === 0;
            down.disabled = index === total - 1;
            actions.classList.add("dw-list-row__actions--shown");
            actions.append(up, down);
            return actions;
        }
        actions.append(
            iconButton(faPen, t("outfits.rename"), () => void this.afterAsync(rename(outfit))),
            iconButton(faCopy, t("outfits.copy_code"), () => copyText(outfitShareCode(outfit), t("toasts.code_copied"))),
            iconButton(faTrashCan, t("common.delete"), () => void this.afterAsync(remove([outfit.name])), "dw-iconbtn--danger")
        );
        return actions;
    }

    private move(name: string, direction: -1 | 1): void {
        guarded(() => moveWithinFolder(name, direction));
        this.redraw?.();
    }

    private toggleSelected(name: string): void {
        if (!this.selected.delete(name)) this.selected.add(name);
        this.redraw?.();
    }

    private focusOutfit(name: string): void {
        session.focused = session.focused === name ? null : name;
        this.refresh();
    }

    private renderBulk(bar: HTMLElement): void {
        bar.replaceChildren();
        for (const name of [...this.selected]) if (!findOutfit(name)) this.selected.delete(name);
        bar.hidden = this.selected.size === 0;
        if (bar.hidden) return;

        const names = [...this.selected];
        const destinations = store().folders.filter((folder) => folder !== session.folder);
        const move = el("select", "dw-input dw-popup");
        move.append(el("option", "", t("outfits.move_to")));
        for (const folder of destinations) {
            const option = el("option", "", folderLabel(folder));
            option.value = folder;
            move.append(option);
        }
        move.disabled = destinations.length === 0;
        move.addEventListener("change", () => this.moveSelected(names, move.value));

        const clear = iconButton(faXmark, t("outfits.clear_selection"), () => {
            this.selected.clear();
            this.redraw?.();
        });
        const erase = iconButton(faTrashCan, t("common.delete"), () => void this.removeSelected(names), "dw-iconbtn--danger");
        bar.append(el("span", "dw-bulk__count", t("outfits.selected", { count: names.length })), move, erase, clear);
    }

    private moveSelected(names: string[], folder: string): void {
        if (!folder) return;
        const result = guarded(() => moveOutfits(names, folder));
        if (!result) return;
        this.selected.clear();
        if (result.moved) toasts.success({ message: t("toasts.outfits_moved", { count: result.moved, folder: folderLabel(folder) }) });
        if (result.conflicts) toasts.warning({ message: t("toasts.move_conflicts", { count: result.conflicts }) });
        this.refresh();
    }

    private async removeSelected(names: string[]): Promise<void> {
        if (await remove(names)) this.selected.clear();
        this.refresh();
    }

    private renderFocus(body: HTMLElement): void {
        body.replaceChildren();
        const outfit = this.focusedOutfit();
        if (!outfit) {
            body.append(el("p", "dw-focus__hint", t("outfits.pick_one")));
            body.append(this.padlockRow(), this.studioButton(null));
            return;
        }
        const head = el("div", "dw-focus__head");
        head.append(el("p", "dw-focus__name", outfit.name), el("p", "dw-focus__folder", folderLabel(outfit.folder ?? MAIN_FOLDER)));
        const actions = el("div", "dw-focus__actions");
        const wearButton = this.focusButton(t("outfits.wear"), faShirt, () => void this.wear(outfit), "primary");
        wearButton.disabled = !canDress(this.target);
        const count = toggleCount(outfit.name);
        actions.append(
            wearButton,
            this.focusButton(count ? t("outfits.options_count", { count }) : t("outfits.options"), faSliders, () => void this.slotOptions(outfit)),
            this.studioButton(outfit.name)
        );
        if (count) actions.append(this.focusButton(t("outfits.filtered_copy"), faFloppyDisk, () => void this.afterAsync(saveFilteredCopy(this.target, outfit))));
        body.append(head, actions, this.padlockRow());
        if (!canDress(this.target)) body.append(el("p", "dw-focus__note", t("outfits.no_permission")));
        else body.append(el("p", "dw-focus__note", t("outfits.locked_note")));
    }

    private focusButton(text: string, glyph: Parameters<typeof icon>[0], onClick: () => void, variant: "primary" | "secondary" = "secondary"): HTMLButtonElement {
        const button = el("button", `dw-button dw-button--${variant}`);
        button.type = "button";
        button.append(icon(glyph), el("span", "dw-button__label", text));
        button.addEventListener("click", onClick);
        return button;
    }

    private studioButton(outfit: string | null): HTMLButtonElement {
        return this.focusButton(t("outfits.studio"), faPalette, () => this.studio(outfit));
    }

    private padlockRow(): HTMLElement {
        const row = el("div", "dw-focus__padlock");
        const select = el("select", "dw-input dw-popup");
        const choices = padlockChoices(this.target);
        if (!choices.includes(padlockSession.choice)) padlockSession.choice = "keep";
        for (const choice of choices) {
            const option = el("option", "", padlockName(choice));
            option.value = choice;
            option.selected = choice === padlockSession.choice;
            select.append(option);
        }
        select.addEventListener("change", () => void this.choosePadlock(select.value));
        row.append(icon(faLock), select);
        if (needsSettings(padlockSession.choice)) {
            row.append(iconButton(faGear, t("padlocks.settings"), () => void configurePadlock(padlockSession.choice)));
        }
        return row;
    }

    private async choosePadlock(choice: PadlockChoice): Promise<void> {
        const previous = padlockSession.choice;
        padlockSession.choice = choice;
        if (needsSettings(choice) && !(await configurePadlock(choice))) padlockSession.choice = previous;
        this.refresh();
    }

    private async slotOptions(outfit: Outfit): Promise<void> {
        const items = outfitItems(outfit);
        if (!items) {
            toasts.error({ message: t("toasts.outfit_unreadable") });
            return;
        }
        await openSlotOptions(this.target, outfit.name, items as unknown as Record<string, unknown>[]);
        this.refresh();
    }

    private async wear(outfit: Outfit): Promise<void> {
        session.focused = outfit.name;
        this.refresh();
        if (!(await confirmWear(this.target, outfit))) return;
        if (wear(this.target, outfit)) this.exit();
        else this.refresh();
    }

    private foldersPage(page: HTMLElement): void {
        this.pageHead(page, t("nav.folders"), t("folders.intro"));
        const create = el("button", "dw-button dw-button--secondary");
        create.type = "button";
        create.append(icon(faFolderPlus), el("span", "dw-button__label", t("folders.create")));
        create.addEventListener("click", () => void this.createFolder(body));
        const body = this.section({ parent: page, title: t("folders.title"), aside: [create] });
        this.renderFolders(body);
    }

    private renderFolders(body: HTMLElement): void {
        body.replaceChildren();
        for (const folder of store().folders) body.append(this.folderLine(folder, body));
    }

    private folderLine(folder: string, body: HTMLElement): HTMLElement {
        const line = el("div", "dw-form-row");
        const texts = el("div", "dw-form-row__texts");
        texts.append(el("p", "dw-form-row__label", folderLabel(folder)), el("p", "dw-form-row__description", t("folders.outfits", { count: outfitsIn(folder).length })));
        const controls = el("div", "dw-form-row__control");
        controls.append(iconButton(faFolderOpen, t("folders.open"), () => {
            session.folder = folder;
            this.selected.clear();
            toasts.info({ message: t("toasts.folder_opened", { folder: folderLabel(folder) }) });
        }));
        if (folder !== MAIN_FOLDER) {
            controls.append(
                iconButton(faPen, t("folders.rename"), () => void this.renameFolder(folder, body)),
                iconButton(faTrashCan, t("common.delete"), () => void this.deleteFolder(folder, body), "dw-iconbtn--danger")
            );
        }
        line.append(texts, controls);
        return line;
    }

    private async createFolder(body: HTMLElement): Promise<void> {
        const taken = (name: string) => (folderExists(name) ? t("names.folder_exists") : null);
        const name = await askName(t("dialogs.folder_name"), "folder", { taken });
        if (!name || guarded(() => createFolder(name)) === null) return;
        toasts.success({ message: t("toasts.folder_created", { folder: name }) });
        this.renderFolders(body);
    }

    private async renameFolder(folder: string, body: HTMLElement): Promise<void> {
        const taken = (name: string) => (name === folder ? t("names.unchanged") : folderExists(name) ? t("names.folder_exists") : null);
        const name = await askName(t("dialogs.rename_folder", { folder }), "folder", { value: folder, taken });
        if (!name || guarded(() => renameFolder(folder, name)) === null) return;
        toasts.success({ message: t("toasts.folder_renamed", { folder: name }) });
        this.renderFolders(body);
    }

    private async deleteFolder(folder: string, body: HTMLElement): Promise<void> {
        if (outfitsIn(folder).length > 0) {
            toasts.error({ message: t("toasts.folder_not_empty") });
            return;
        }
        if (!guarded(() => deleteFolder(folder))) return;
        toasts.success({ message: t("toasts.folder_deleted", { folder }) });
        this.renderFolders(body);
    }

    private backupPage(page: HTMLElement): void {
        this.pageHead(page, t("nav.backup"), t("backup.intro"));
        const files = this.section({ parent: page, title: t("backup.files") });
        this.actionRow(files, t("backup.save"), t("backup.save_hint"), t("backup.save_button"), () => backupToFile());
        this.actionRow(files, t("backup.restore"), t("backup.restore_hint"), t("backup.restore_button"), () => void restoreFromFile());
        const other = this.section({ parent: page, title: t("backup.other") });
        this.actionRow(other, t("backup.import_bcom"), t("backup.import_bcom_hint"), t("backup.import_button"), () => void importBcomAgain());
        const danger = this.section({ parent: page, title: t("backup.danger") });
        this.actionRow(danger, t("backup.delete_all"), t("backup.delete_all_hint"), t("common.delete"), () => void this.deleteAll(), "danger");
    }

    private actionRow(parent: HTMLElement, label: string, description: string, text: string, onClick: () => void, variant: "secondary" | "danger" = "secondary"): void {
        const slot = this.row({ parent, label, description });
        this.button({ parent: slot, text, variant, onClick });
    }

    private settingsPage(page: HTMLElement): void {
        this.pageHead(page, t("nav.settings"));
        const general = this.section({ parent: page, title: t("settings.general") });
        const language = this.row({ parent: general, label: t("settings.language") });
        const items = [{ label: t("settings.language_auto"), value: "" }, ...LANGUAGES.map((entry) => ({ label: entry.name, value: entry.code }))];
        this.segmented({ parent: language, items, value: store().settings.language ?? "", onChange: (value) => this.setLanguage(value), menu: true });
        const storage = this.row({ parent: general, label: t("settings.storage"), description: t("settings.storage_hint") });
        storage.append(el("span", "dw-form-row__value", t("settings.storage_value", { count: store().outfits.length, size: (storedSize() / 1024).toFixed(1) })));

        const about = this.section({ parent: page, title: t("settings.about") });
        this.text({ parent: about, text: t("settings.version", { version: MOD_VERSION }) });
        this.text({ parent: about, text: t("settings.credits"), tone: "muted" });
        this.text({ parent: about, text: t("settings.licenses"), tone: "small" });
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
