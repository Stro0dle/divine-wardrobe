import { MAIN_FOLDER } from "@/config";
import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { store } from "@/storage/store";
import { outfitsIn } from "@/outfits/library";
import { session } from "@/outfits/session";
import { folderLabel } from "../actions";
import { armoireIcon } from "../armoireIcons";
import { button } from "./widgets";

/** The open folder, then those opened lately, then the others: three at most. */
function recentFolders(): string[] {
    const all = store().folders;
    const others = all.filter((folder) => folder !== MAIN_FOLDER).sort((a, b) => a.localeCompare(b));
    const order = [session.folder, ...session.recentFolders, MAIN_FOLDER, ...others];
    return [...new Set(order)].filter((folder) => all.includes(folder)).slice(0, 3);
}

/** The row of recent drawers under the rack. */
export function renderRecents(row: HTMLElement, showFolder: (folder: string) => void, showAll: () => void): void {
    const chips = el("div", "dw-recents__chips");
    for (const folder of recentFolders()) {
        const chip = button("dw-chip-drawer", "", "drawers", () => showFolder(folder));
        if (folder === session.folder) chip.setAttribute("aria-current", "true");
        chip.title = folderLabel(folder);
        chip.append(el("span", "dw-chip-drawer__name", folderLabel(folder)), el("span", "dw-chip-drawer__badge", String(outfitsIn(folder).length)));
        chips.append(chip);
    }
    const all = button("dw-recents__all", t("outfits.all_drawers", { count: store().folders.length }), undefined, showAll);
    all.append(armoireIcon("arrow"));
    row.replaceChildren(el("p", "dw-kicker", t("outfits.recent")), chips, all);
}
