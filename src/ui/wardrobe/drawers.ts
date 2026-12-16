import { MAIN_FOLDER } from "@/config";
import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { toasts } from "@/sdk/ui/toasts";
import { store } from "@/storage/store";
import { createFolder, deleteFolder, folderExists, outfitsIn, pinnedFolders, renameFolder, setMainFolderName, setPinned } from "@/outfits/library";
import { session } from "@/outfits/session";
import { askName, drawerNameTaken, folderLabel, guarded } from "../actions";
import { armoireIcon } from "../armoireIcons";
import type { MetaFiller } from "./meta";
import { button, countText, fold, iconButton, mark } from "./widgets";

type DrawerSort = "az" | "recent" | "size";
const SORTS: readonly DrawerSort[] = ["az", "recent", "size"];

export interface DrawerHost {
    readonly meta: MetaFiller
    openInRack(folder: string): void
    reloadPage(): void
}

/** The folders page: the chest of drawers and the drawer shown open. */
export class DrawerChest {
    private query = "";
    private sort: DrawerSort = "az";
    /** Drawer shown open in the chest; the rail's folder until another is picked. */
    private openDrawer: string | null = null;

    public constructor(private readonly host: DrawerHost) {}

    public prepare(): void {
        if (!this.openDrawer || !folderExists(this.openDrawer)) this.openDrawer = folderExists(session.folder) ? session.folder : MAIN_FOLDER;
    }

    public build(commode: HTMLElement): void {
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
        input.value = this.query;
        input.addEventListener("input", () => {
            this.query = input.value.trim();
            renderChest();
        });
        search.append(armoireIcon("search"), input);
        const sorts = el("div", "dw-sorts");
        sorts.setAttribute("role", "group");
        sorts.setAttribute("aria-label", t("folders.sort"));
        const sortButtons = SORTS.map((sort) => {
            const option = button("", t(`folders.sort_${sort}`), undefined, () => {
                this.sort = sort;
                sortButtons.forEach((other, index) => other.setAttribute("aria-pressed", String(SORTS[index] === sort)));
                renderChest();
            });
            option.setAttribute("aria-pressed", String(sort === this.sort));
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
        if (this.sort === "az") sorted.sort((a, b) => folderLabel(a).localeCompare(folderLabel(b)));
        if (this.sort === "size") sorted.sort((a, b) => outfitsIn(b).length - outfitsIn(a).length || folderLabel(a).localeCompare(folderLabel(b)));
        if (this.sort === "recent") {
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
        const query = fold(this.query);
        const pins = pinnedFolders();
        const found = store().folders.filter((folder) => !query || fold(folderLabel(folder)).includes(query));
        const pinned = query ? [] : [MAIN_FOLDER, ...pins].filter((folder) => found.includes(folder));
        const rest = this.sortedDrawers(found.filter((folder) => !pinned.includes(folder)));
        const anchors = new Map<string, HTMLElement>();
        const lettered = this.sort === "az" && !query;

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
                el("p", "", t("folders.no_match", { query: this.query })),
                button("dw-btn dw-btn--gold", t("folders.create_named", { query: this.query }), "plus", () => void this.createDrawer(this.query))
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
        if (folder === MAIN_FOLDER) count.append(mark("lock", t("folders.default")));
        if (pinned) count.append(mark("pin", t("folders.pinned_mark"), true));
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
        tile.addEventListener("dblclick", () => this.host.openInRack(folder));
        return tile;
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
        const open = button("dw-btn dw-btn--gold", t("folders.open_in_rack"), undefined, () => this.host.openInRack(folder));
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

        const meta = this.host.meta;
        meta.reset();
        let content: HTMLElement;
        if (outfits.length) {
            content = el("div", "dw-drawer__list");
            for (const outfit of outfits) {
                const slip = el("button", "dw-slip");
                slip.type = "button";
                slip.title = outfit.name;
                const slipMeta = el("span", "dw-slip__meta");
                slip.append(el("span", "dw-slip__name", outfit.name), slipMeta);
                slip.addEventListener("click", () => {
                    session.focused = outfit.name;
                    this.host.openInRack(folder);
                });
                meta.push(slipMeta, outfit);
                content.append(slip);
            }
        } else {
            content = el("div", "dw-drawer__empty");
            content.append(armoireIcon("drawers"), el("p", "dw-drawer__empty-title", t("folders.empty_title")), el("p", "dw-drawer__empty-text", t("folders.empty_text")));
        }
        panel.replaceChildren(head, content);
        meta.fill();
    }

    private async createDrawer(suggested = ""): Promise<void> {
        const name = await askName(t("dialogs.folder_name"), "folder", { value: suggested, taken: drawerNameTaken });
        if (!name || guarded(() => createFolder(name)) === null) return;
        toasts.success({ message: t("toasts.folder_created", { folder: name }) });
        this.openDrawer = name;
        this.query = "";
        this.host.reloadPage();
    }

    private async renameDrawer(folder: string, changed: () => void): Promise<void> {
        const taken = (name: string) => (name === folder ? t("names.unchanged") : drawerNameTaken(name));
        const name = await askName(t("dialogs.rename_folder", { folder }), "folder", { value: folder, taken });
        if (!name || guarded(() => renameFolder(folder, name)) === null) return;
        toasts.success({ message: t("toasts.folder_renamed", { folder: name }) });
        this.openDrawer = name;
        changed();
    }

    /** Renames the label only: the default drawer stays first, its outfits keep their folder; its usual name restores the default. */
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
}
