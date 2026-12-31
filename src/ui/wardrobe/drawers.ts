import { MAIN_FOLDER } from "@/config";
import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { toasts } from "@/sdk/ui/toasts";
import { store } from "@/storage/store";
import { createFolder, deleteFolder, folderExists, outfitsIn, pinnedFolders, renameFolder, setMainFolderName, setPinned } from "@/outfits/library";
import { session } from "@/outfits/session";
import { askName, drawerNameTaken, folderLabel, guarded } from "../actions";
import { button, countText, fold, iconButton, mark, matches } from "./widgets";

type DrawerSort = "az" | "recent" | "size";
const SORTS: readonly DrawerSort[] = ["az", "recent", "size"];
/** "New drawer" value of the small screens' list. A drawer name cannot hold \0. */
const NEW_DRAWER = "\u0000new";

export interface DrawerHost {
    /** Shows a drawer's outfits on the rack, ending the search. */
    show(folder: string): void
    redraw(): void
}

/** The drawers beside the rack: all of them, or those the search finds. */
export class DrawerList {
    private sort: DrawerSort = "az";
    /** Taken when the list is built or sorted: opening a drawer must not make it jump to the top. */
    private recent: string[] = [];
    private counts = new Map<string, number>();
    private list: HTMLElement | null = null;
    private total: HTMLElement | null = null;

    public constructor(private readonly host: DrawerHost) {}

    public build(column: HTMLElement): void {
        this.recent = [...session.recentFolders];
        const head = el("div", "dw-drawers__head");
        this.total = el("span", "dw-drawers__total");
        head.append(
            el("h2", "dw-drawers__title", t("folders.title")),
            this.total,
            iconButton("dw-square dw-square--dark", "plus", t("folders.create"), () => void this.create())
        );
        const sorts = el("div", "dw-sorts");
        sorts.setAttribute("role", "group");
        sorts.setAttribute("aria-label", t("folders.sort"));
        const sortButtons = SORTS.map((sort) => {
            const option = button("", t(`folders.sort_${sort}`), undefined, () => {
                this.sort = sort;
                this.recent = [...session.recentFolders];
                sortButtons.forEach((other, index) => other.setAttribute("aria-pressed", String(SORTS[index] === sort)));
                this.host.redraw();
            });
            option.setAttribute("aria-pressed", String(sort === this.sort));
            return option;
        });
        sorts.append(...sortButtons);
        this.list = el("div", "dw-drawers__list");
        column.append(head, sorts, this.list);
    }

    /** `search`: what is typed; drawers holding a match stay listed, like those whose name matches. */
    public render(search: string): void {
        const { list, total } = this;
        if (!list || !total) return;
        const query = fold(search);
        const all = store().folders;
        const holding = new Set<string>();
        this.counts = new Map();
        for (const outfit of store().outfits) {
            const folder = outfit.folder ?? MAIN_FOLDER;
            this.counts.set(folder, (this.counts.get(folder) ?? 0) + 1);
            if (query && matches(outfit, query)) holding.add(folder);
        }
        total.textContent = String(all.length);

        const pins = pinnedFolders();
        const found = all.filter((folder) => !query || holding.has(folder) || fold(folderLabel(folder)).includes(query));
        const pinned = [MAIN_FOLDER, ...pins].filter((folder) => found.includes(folder));
        const rest = this.sorted(found.filter((folder) => !pinned.includes(folder)));
        const row = (folder: string) => this.row(folder, pins.includes(folder), !query && folder === session.folder);
        const children: HTMLElement[] = pinned.map(row);
        if (pinned.length && rest.length) children.push(el("hr", "dw-drawers__rule"));
        children.push(...rest.map(row));
        if (found.length === 0) children.push(el("p", "dw-drawers__none", t("folders.no_match", { query: search })));
        if (query && !all.some((folder) => fold(folderLabel(folder)) === query)) {
            children.push(button("dw-drawers__create", t("folders.create_named", { query: search }), "plus", () => void this.create(search)));
        }

        const scroll = list.scrollTop;
        const first = list.childElementCount === 0;
        const hadFocus = list.contains(document.activeElement);
        list.replaceChildren(...children);
        list.scrollTop = scroll;
        const current = list.querySelector<HTMLElement>("[aria-current]");
        if (hadFocus) current?.focus({ preventScroll: true });
        if (first && current) list.scrollTop = Math.max(0, current.offsetTop - list.clientHeight / 2);
    }

    /** Small screens have no room for the column: the same drawers in a list. */
    public picker(): HTMLSelectElement {
        const select = el("select", "dw-pick dw-rack__drawer");
        select.setAttribute("aria-label", t("folders.title"));
        const option = (text: string, value: string) => {
            const element = el("option", "", text);
            element.value = value;
            element.selected = value === session.folder;
            select.append(element);
        };
        const top = [MAIN_FOLDER, ...pinnedFolders()];
        for (const folder of [...top, ...this.sorted(store().folders.filter((each) => !top.includes(each)))]) option(`${folderLabel(folder)} (${this.counts.get(folder) ?? 0})`, folder);
        option(t("outfits.new_drawer"), NEW_DRAWER);
        select.addEventListener("change", () => {
            if (select.value !== NEW_DRAWER) return this.host.show(select.value);
            select.value = session.folder;
            void this.create();
        });
        return select;
    }

    /** Pin, rename, delete: for the drawer on the rack. */
    public actions(folder: string): HTMLElement {
        const actions = el("div", "dw-rack__actions");
        if (folder === MAIN_FOLDER) {
            actions.append(iconButton("dw-square dw-square--plain", "pen", t("folders.rename"), () => void this.renameMain()));
            return actions;
        }
        const pinned = pinnedFolders().includes(folder);
        const pin = iconButton("dw-square dw-square--plain", "pin", t(pinned ? "folders.unpin" : "folders.pin"), () => {
            if (guarded(() => setPinned(folder, !pinned)) !== null) this.host.redraw();
        });
        pin.setAttribute("aria-pressed", String(pinned));
        actions.append(
            pin,
            iconButton("dw-square dw-square--plain", "pen", t("folders.rename"), () => void this.rename(folder)),
            iconButton("dw-square dw-square--plain dw-square--rose", "trash", t("folders.delete"), () => this.delete(folder))
        );
        return actions;
    }

    private sorted(names: string[]): string[] {
        const byName = (a: string, b: string) => folderLabel(a).localeCompare(folderLabel(b));
        const count = (folder: string) => this.counts.get(folder) ?? 0;
        if (this.sort === "az") return [...names].sort(byName);
        if (this.sort === "size") return [...names].sort((a, b) => count(b) - count(a) || byName(a, b));
        // Opened this session first, then the newest made.
        const all = store().folders;
        const rank = (folder: string) => {
            const opened = this.recent.indexOf(folder);
            return opened >= 0 ? opened : this.recent.length + (all.length - all.indexOf(folder));
        };
        return [...names].sort((a, b) => rank(a) - rank(b));
    }

    private row(folder: string, pinned: boolean, current: boolean): HTMLElement {
        const row = el("button", "dw-tile");
        row.type = "button";
        if (current) row.setAttribute("aria-current", "true");
        const count = this.counts.get(folder) ?? 0;
        row.title = `${folderLabel(folder)} · ${countText(count)}`;
        row.append(el("span", "dw-tile__name", folderLabel(folder)));
        if (folder === MAIN_FOLDER) row.append(mark("lock", t("folders.default")));
        if (pinned) row.append(mark("pin", t("folders.pinned_mark"), true));
        const badge = el("span", "dw-tile__count", String(count));
        if (count === 0) badge.classList.add("dw-tile__count--none");
        row.append(badge);
        row.addEventListener("click", () => this.host.show(folder));
        return row;
    }

    private async create(suggested = ""): Promise<void> {
        const name = await askName(t("dialogs.folder_name"), "folder", { value: suggested, taken: drawerNameTaken });
        if (!name || guarded(() => createFolder(name)) === null) return;
        toasts.success({ message: t("toasts.folder_created", { folder: name }) });
        this.host.show(name);
    }

    private async rename(folder: string): Promise<void> {
        const taken = (name: string) => (name === folder ? t("names.unchanged") : drawerNameTaken(name));
        const name = await askName(t("dialogs.rename_folder", { folder }), "folder", { value: folder, taken });
        if (!name || guarded(() => renameFolder(folder, name)) === null) return;
        this.recent = this.recent.map((each) => (each === folder ? name : each));
        toasts.success({ message: t("toasts.folder_renamed", { folder: name }) });
        this.host.redraw();
    }

    /** Renames the label only: the default drawer stays first, its outfits keep their folder; its usual name restores the default. */
    private async renameMain(): Promise<void> {
        const current = folderLabel(MAIN_FOLDER);
        const usual = new Set([MAIN_FOLDER, t("folders.main")].map((name) => name.toLowerCase()));
        const isUsual = (name: string) => usual.has(name.toLowerCase());
        const taken = (name: string) => (name === current ? t("names.unchanged") : !isUsual(name) && folderExists(name) ? t("names.folder_exists") : null);
        const message = t("dialogs.rename_main", { main: t("folders.main"), folder: current });
        const name = await askName(message, "folder", { value: current, taken, allowReserved: true });
        if (!name || guarded(() => setMainFolderName(isUsual(name) ? null : name)) === null) return;
        toasts.success({ message: t("toasts.folder_renamed", { folder: folderLabel(MAIN_FOLDER) }) });
        this.host.redraw();
    }

    private delete(folder: string): void {
        if (outfitsIn(folder).length > 0) {
            toasts.error({ message: t("toasts.folder_not_empty") });
            return;
        }
        if (!guarded(() => deleteFolder(folder))) return;
        toasts.success({ message: t("toasts.folder_deleted", { folder }) });
        this.host.show(MAIN_FOLDER);
    }
}
