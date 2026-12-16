import { LIMITS, MOD_VERSION } from "@/config";
import { LANGUAGES, t } from "@/i18n";
import { el, type SegmentedOptions } from "@/sdk/ui/screen";
import { store, storedSize } from "@/storage/store";
import { backupToFile, importBcomAgain, restoreFromFile } from "../actions";
import { armoireIcon, type ArmoireIcon } from "../armoireIcons";
import { button } from "./widgets";

export interface VaultHost {
    refresh(): void
    deleteAll(): void
    segmented(options: SegmentedOptions<string>): HTMLElement
    setLanguage(code: string): void
}

/** The backup chest and the settings, one card each. */
export function buildVault(column: HTMLElement, host: VaultHost): void {
    backupCard(column, host);
    settingsCard(column, host);
}

async function afterAsync(action: Promise<unknown>, host: VaultHost): Promise<void> {
    await action;
    host.refresh();
}

function backupCard(column: HTMLElement, host: VaultHost): void {
    const vault = card(column, "chest", t("backup.title"), t("backup.intro"));
    vault.append(
        cell("save", t("backup.save"), t("backup.save_hint"), button("dw-btn dw-btn--gold", t("backup.save_button"), undefined, () => backupToFile())),
        cell("restore", t("backup.restore"), t("backup.restore_hint"), button("dw-btn dw-btn--line", t("backup.restore_button"), undefined, () => void afterAsync(restoreFromFile(), host))),
        cell("importCode", t("backup.import_bcom"), t("backup.import_bcom_hint"), button("dw-btn dw-btn--line", t("backup.import_button"), undefined, () => void afterAsync(importBcomAgain(), host))),
        cell("trash", t("backup.delete_all"), t("backup.delete_all_hint"), button("dw-btn dw-btn--danger", t("backup.delete_button"), undefined, () => host.deleteAll()), true)
    );
}

function settingsCard(column: HTMLElement, host: VaultHost): void {
    const settings = card(column, "gear", t("settings.title"), t("settings.intro"));
    const language = el("div", "dw-cell");
    language.append(el("p", "dw-cell__title", t("settings.language")));
    const items = [{ label: t("settings.language_auto"), value: "" }, ...LANGUAGES.map((entry) => ({ label: entry.name, value: entry.code }))];
    host.segmented({ parent: language, items, value: store().settings.language ?? "", label: t("settings.language"), onChange: (value) => host.setLanguage(value) });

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

function card(parent: HTMLElement, glyph: ArmoireIcon, title: string, intro: string): HTMLElement {
    const section = el("section", "dw-vault dw-paper");
    section.setAttribute("aria-label", title);
    const texts = el("div");
    texts.append(el("h2", "dw-vault__title", title), el("p", "dw-vault__intro", intro));
    const head = el("div", "dw-vault__head");
    head.append(armoireIcon(glyph), texts);
    const cells = el("div", "dw-vault__cells");
    section.append(head, cells);
    parent.append(section);
    return cells;
}

function cell(glyph: ArmoireIcon, title: string, text: string, action: HTMLElement, danger = false): HTMLElement {
    const element = el("div", `dw-cell${danger ? " dw-cell--danger" : ""}`);
    const badge = el("span", "dw-cell__badge");
    badge.append(armoireIcon(glyph));
    element.append(badge, el("p", "dw-cell__title", title), el("p", "dw-cell__text", text), el("div", "dw-cell__spacer"), action);
    return element;
}
