import { LIMITS, MAIN_FOLDER, MOD_VERSION } from "@/config";
import { t } from "@/i18n";
import { logger } from "@/sdk/log";
import { choiceDialog, confirmDialog, promptDialog } from "@/sdk/ui/dialogs";
import { showModal } from "@/sdk/ui/modal";
import { toasts } from "@/sdk/ui/toasts";
import { exportStore, outfitItems, outfitCode, store, type Outfit, type WardrobeStore } from "@/storage/store";
import { applyItems, blocksCosplay, captureItems, decompressProperties, filteredItems, isOwnCharacter, normalizeItem, sectionOf, shouldApplyGroup, withPadlockChoice } from "@/outfits/apply";
import { decodeCode, encodeItems } from "@/outfits/codes";
import { checkName, deleteEverything, deleteOutfits, findOutfit, folderExists, freeSlots, importFromBcom, mainFolderName, nameConflict, readBackup, renameOutfit, restoreBackup, restoreConflicts, saveOutfit, type NameKind, type RestoreMode } from "@/outfits/library";
import { padlockSession } from "@/outfits/padlocks";
import { clearChoices, lockSkipsOf, session, takeOffOf, togglesOf } from "@/outfits/session";
import type { OutfitItem } from "@/outfits/types";

/** Runs a store change; a failed save (storage full...) shows a toast instead of throwing. */
export function guarded<T>(change: () => T): T | null {
    try {
        return change();
    } catch (error) {
        logger.error("Saving failed:", error);
        toasts.error({ title: t("toasts.save_failed"), message: t("toasts.save_failed_hint") });
        return null;
    }
}

export const folderLabel = (folder: string) => (folder === MAIN_FOLDER ? mainFolderName() ?? t("folders.main") : folder);

export const drawerNameTaken = (name: string): string | null => (folderExists(name) || name === folderLabel(MAIN_FOLDER) ? t("names.folder_exists") : null);

/** `taken` returns why an otherwise valid name is refused. */
export async function askName(message: string, kind: NameKind, options: { value?: string; taken?: (name: string) => string | null; allowReserved?: boolean } = {}): Promise<string | null> {
    let prompt = message;
    let value = options.value ?? "";
    for (;;) {
        const answer = await promptDialog(prompt, { value, maxLength: kind === "folder" ? LIMITS.folderName : LIMITS.outfitName });
        if (answer === null) return null;
        const check = checkName(answer, kind, options.allowReserved);
        const problem = "name" in check ? options.taken?.(check.name) ?? null : t(`names.${check.error}`, { max: check.max ?? 0 });
        if ("name" in check && !problem) return check.name;
        prompt = `${problem}\n${message}`;
        value = answer;
    }
}

/** Name for a new outfit in `folder`; confirms replacing one of the same name there. */
async function askOutfitName(message: string, folder: string, value?: string): Promise<string | null> {
    const taken = (name: string) => {
        const { elsewhere } = nameConflict(name, folder);
        return elsewhere.length ? t("names.taken_elsewhere", { folders: elsewhere.map(folderLabel).join(", ") }) : null;
    };
    const name = await askName(message, "outfit", { taken, value });
    if (!name || !nameConflict(name, folder).here) return name;
    return (await confirmDialog(t("dialogs.replace_outfit", { name, folder: folderLabel(folder) }))) ? name : null;
}

function keep(name: string, items: OutfitItem[]): string | null {
    if (items.length === 0) {
        toasts.error({ message: t("toasts.nothing_to_save") });
        return null;
    }
    const result = guarded(() => saveOutfit(name, session.folder, items));
    if (!result) return null;
    toasts.success({ message: t(result === "replaced" ? "toasts.outfit_replaced" : "toasts.outfit_saved", { name }) });
    return name;
}

function hasRoom(): boolean {
    if (freeSlots() > 0) return true;
    toasts.error({ message: t("toasts.limit_reached", { max: LIMITS.outfits }) });
    return false;
}

export async function saveCurrent(target: Character): Promise<string | null> {
    if (!hasRoom()) return null;
    const name = await askOutfitName(t("dialogs.outfit_name"), session.folder);
    return name ? keep(name, captureItems(target)) : null;
}

/** Saves what wearing `outfit` with its slot choices would give, as a new outfit. */
export async function saveFilteredCopy(target: Character, outfit: Outfit): Promise<string | null> {
    if (!hasRoom()) return null;
    const name = await askOutfitName(t("dialogs.copy_name", { name: outfit.name }), session.folder);
    if (!name) return null;
    const source = (outfitItems(outfit) ?? []).map(normalizeItem);
    const skipLocks = padlockSession.choice === "keep" ? lockSkipsOf(outfit.name) : undefined;
    return keep(name, filteredItems(target, source, togglesOf(outfit.name), !!outfit.isHairOnly, skipLocks));
}

/** The code's items this game knows, read back as a save would store them. Body slots only when asked. */
function importedItems(items: OutfitItem[], withBody: boolean): OutfitItem[] {
    const temp = CharacterLoadSimple("DivineWardrobe_Import");
    temp.Appearance = items.filter((item) => withBody || sectionOf(item.Group) !== "body").flatMap((item) => {
        const asset = AssetGet(temp.AssetFamily, item.Group as AssetGroupName, item.Name);
        return asset ? [{ Asset: asset, Color: item.Color ?? "Default", Property: decompressProperties(asset, item.Property) ?? {}, Craft: item.Craft } as Item] : [];
    });
    return captureItems(temp);
}

async function importText(code: string, withBody: boolean, suggested?: string): Promise<string | null> {
    const decoded = decodeCode(code);
    if ("error" in decoded) {
        toasts.error({ message: t(`codes.${decoded.error}`) });
        return null;
    }
    const items = importedItems(decoded.items, withBody);
    if (items.length === 0) {
        toasts.error({ message: t(withBody ? "codes.invalid_items" : "codes.body_only") });
        return null;
    }
    const name = await askOutfitName(t("dialogs.outfit_name"), session.folder, suggested);
    return name ? keep(name, items) : null;
}

type ImportSource = ({ text: string } | { file: File }) & { withBody: boolean };

function importDialog(): Promise<ImportSource | null> {
    return new Promise((resolve) => {
        const label = document.createElement("p");
        label.textContent = t("dialogs.paste_or_file");
        const input = document.createElement("textarea");
        input.rows = 4;
        input.spellcheck = false;
        input.className = "dw-input";
        input.placeholder = t("dialogs.code_placeholder");
        const body = document.createElement("input");
        body.type = "checkbox";
        body.className = "dw-check";
        const bodyRow = document.createElement("label");
        bodyRow.className = "dw-cat__label";
        bodyRow.style.marginTop = "0.8em";
        bodyRow.append(body, t("dialogs.import_body"));
        showModal({
            title: t("outfits.import_code"),
            body: [label, input, bodyRow],
            buttons: [
                { text: t("common.cancel"), variant: "secondary", onClick: () => resolve(null) },
                { text: t("dialogs.import_file"), variant: "secondary", onClick: () => void pickFile().then((file) => resolve(file ? { file, withBody: body.checked } : null)) },
                { text: t("dialogs.import_ok"), variant: "primary", onClick: () => resolve({ text: input.value.trim(), withBody: body.checked }) }
            ],
            onDismiss: () => resolve(null)
        });
    });
}

/** A .json file: one outfit (item list), or a whole backup, which goes through restore. */
async function importFile(file: File, withBody: boolean): Promise<boolean> {
    const text = await file.text();
    const backup = readBackup(text);
    if (backup) return restoreBackupFile(backup);
    if (!hasRoom()) return false;
    const suggested = file.name.replace(/\.[^.]*$/, "").slice(0, LIMITS.outfitName);
    return (await importText(text, withBody, suggested)) !== null;
}

export async function importOutfit(): Promise<boolean> {
    const source = await importDialog();
    if (!source) return false;
    if ("file" in source) return importFile(source.file, source.withBody);
    if (!source.text || !hasRoom()) return false;
    return (await importText(source.text, source.withBody)) !== null;
}

export async function rename(outfit: Outfit): Promise<void> {
    const taken = (name: string) => (name === outfit.name ? t("names.unchanged") : null);
    const name = await askName(t("dialogs.rename_outfit", { name: outfit.name }), "outfit", { value: outfit.name, taken });
    if (!name) return;
    if (findOutfit(name) && !(await confirmDialog(t("dialogs.replace_any", { name })))) return;
    if (guarded(() => renameOutfit(outfit.name, name)) !== null) toasts.success({ message: t("toasts.outfit_renamed", { name }) });
}

export async function remove(names: readonly string[]): Promise<boolean> {
    if (names.length === 0) return false;
    const message = names.length === 1 ? t("dialogs.delete_outfit", { name: names[0] }) : t("dialogs.delete_outfits", { count: names.length });
    if (!(await confirmDialog(message, { ok: t("common.delete") }))) return false;
    if (guarded(() => deleteOutfits(names)) === null) return false;
    toasts.success({ message: names.length === 1 ? t("toasts.outfit_deleted", { name: names[0] }) : t("toasts.outfits_deleted", { count: names.length }) });
    return true;
}

export function copyText(text: string, success: string): void {
    if (!text) {
        toasts.error({ message: t("toasts.copy_failed") });
        return;
    }
    navigator.clipboard.writeText(text)
        .then(() => toasts.success({ message: success }))
        .catch(() => void promptDialog(t("dialogs.copy_manually"), { value: text, multiline: true }));
}

export function outfitShareCode(outfit: Outfit): string {
    if (padlockSession.choice === "keep") return outfitCode(outfit);
    return encodeItems(withPadlockChoice((outfitItems(outfit) ?? []).map(normalizeItem), padlockSession.choice));
}

export const currentShareCode = (target: Character) => encodeItems(withPadlockChoice(captureItems(target), padlockSession.choice));

/** Same rule as the server, so it holds without opening the character's dialog first. */
export const canDress = (target: Character) =>
    isOwnCharacter(target) || (typeof ServerChatRoomGetAllowItem === "function" ? ServerChatRoomGetAllowItem(Player, target) : !!target.AllowItem);

const metaCache = new Map<string, string>();

/** What a hanger says of an outfit: its pieces (hair and body aside), and whether some are padlocked. */
export function outfitMeta(outfit: Outfit): string {
    if (outfit.isHairOnly) return t("outfits.meta_hair");
    const cached = metaCache.get(outfit.data);
    if (cached !== undefined) return cached;
    const items = outfitItems(outfit);
    let meta: string;
    if (!items) meta = t("outfits.meta_unreadable");
    else {
        let pieces = 0;
        let hair = false;
        let locked = false;
        for (const item of items) {
            const section = sectionOf(String(item.Group ?? ""));
            if (section === "hair") hair = true;
            if (section === "hair" || section === "body") continue;
            pieces++;
            if ((item.Property as { LockedBy?: unknown } | undefined)?.LockedBy) locked = true;
        }
        meta = pieces === 0 ? t(hair ? "outfits.meta_hair" : "outfits.meta_body") : t(pieces === 1 ? "outfits.meta_piece" : "outfits.meta_pieces", { count: pieces });
        if (locked) meta = t("outfits.meta_locked", { pieces: meta });
    }
    metaCache.set(outfit.data, meta);
    return meta;
}

/** Wears `outfit` on `target`; the focused outfit's slot choices apply, then are cleared. */
export function wear(target: Character, outfit: Outfit): boolean {
    if (!canDress(target)) {
        toasts.error({ message: t("toasts.no_permission") });
        return false;
    }
    const items = outfitItems(outfit);
    if (!items) {
        toasts.error({ message: t("toasts.outfit_unreadable") });
        return false;
    }
    const focused = session.focused === outfit.name;
    const toggles = focused ? togglesOf(outfit.name) : new Set<string>();
    const skipLocks = focused ? lockSkipsOf(outfit.name) : undefined;
    try {
        applyItems(target, items.map(normalizeItem), {
            shouldApply: shouldApplyGroup(isOwnCharacter(target), toggles, !!outfit.isHairOnly, blocksCosplay(target)),
            padlock: padlockSession.choice,
            skipLocks,
            takeOff: focused ? takeOffOf(outfit.name) : undefined,
            refresh: "push"
        });
    } catch (error) {
        logger.error("Wearing failed:", error);
        toasts.error({ message: t("toasts.wear_failed") });
        return false;
    }
    if (focused) clearChoices(outfit.name);
    toasts.success({ message: t("toasts.outfit_worn", { name: outfit.name }) });
    return true;
}

export function backupToFile(): void {
    const data = exportStore();
    if (data.outfits.length === 0) {
        toasts.info({ message: t("toasts.nothing_to_backup") });
        return;
    }
    const now = new Date().toISOString();
    const backup = { version: MOD_VERSION, timestamp: now, memberNumber: Player.MemberNumber, data };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `DivineWardrobe_Backup_${Player.MemberNumber}_${now.split("T")[0]}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toasts.success({ message: t("toasts.backup_done", { count: data.outfits.length }) });
}

function pickFile(): Promise<File | null> {
    return new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,text/plain";
        input.addEventListener("change", () => resolve(input.files?.[0] ?? null), { once: true });
        input.addEventListener("cancel", () => resolve(null), { once: true });
        input.click();
    });
}

async function restoreMode(conflicts: number): Promise<RestoreMode | null> {
    const merge = await choiceDialog<"merge" | "replace">(t("dialogs.restore_merge"), [
        { text: t("dialogs.restore_replace_all"), value: "replace" },
        { text: t("dialogs.restore_merge_button"), value: "merge", primary: true }
    ]);
    if (merge !== "merge") return merge;
    if (conflicts === 0) return "merge_keep";
    return choiceDialog<RestoreMode>(t("dialogs.restore_conflicts", { count: conflicts }), [
        { text: t("dialogs.restore_keep_mine"), value: "merge_keep" },
        { text: t("dialogs.restore_take_file"), value: "merge_replace", primary: true }
    ]);
}

export async function restoreFromFile(): Promise<boolean> {
    const file = await pickFile();
    if (!file) return false;
    const incoming = readBackup(await file.text());
    if (!incoming) {
        toasts.error({ message: t("toasts.backup_invalid") });
        return false;
    }
    return restoreBackupFile(incoming);
}

async function restoreBackupFile(incoming: WardrobeStore): Promise<boolean> {
    const found = t("dialogs.restore_found", { count: incoming.outfits.length, folders: incoming.folders.length });
    if (!(await confirmDialog(found, { ok: t("backup.restore_button") }))) return false;
    const empty = freeSlots() === LIMITS.outfits;
    const mode = empty ? "replace" : await restoreMode(restoreConflicts(incoming));
    if (!mode) return false;
    const imported = guarded(() => restoreBackup(incoming, mode));
    if (imported === null) return false;
    toasts.success({ message: t("toasts.restore_done", { count: imported }) });
    return true;
}

export async function importBcomAgain(): Promise<boolean> {
    if (!(await confirmDialog(t("dialogs.import_bcom")))) return false;
    const added = guarded(() => importFromBcom() ?? -1);
    if (added === null) return false;
    if (added < 0) {
        toasts.info({ message: t("toasts.bcom_none") });
        return false;
    }
    toasts.success({ message: t("toasts.bcom_imported", { count: added }) });
    return true;
}

/** Three steps: the counts with a backup offer, the typed word, a last check. */
export async function deleteAll(): Promise<boolean> {
    const { outfits, folders } = store();
    const counts = { count: outfits.length, folders: Math.max(0, folders.length - 1) };
    if (counts.count === 0 && counts.folders === 0) {
        toasts.info({ message: t("toasts.nothing_to_delete") });
        return false;
    }
    const title = t("backup.delete_all");
    const first = await choiceDialog(t("dialogs.delete_all_first", counts), [
        { text: t("common.cancel"), value: "cancel" },
        { text: t("dialogs.delete_all_backup"), value: "backup", primary: true },
        { text: t("dialogs.delete_all_continue"), value: "continue", danger: true }
    ], title);
    if (first === null || first === "cancel") return false;
    if (first === "backup") backupToFile();

    const word = t("backup.delete_word");
    const typed = await promptDialog(t("dialogs.delete_all", { word }), { title, ok: t("dialogs.delete_all_continue"), danger: true });
    if (typed === null) return false;
    if (typed.trim() !== word) {
        toasts.info({ message: t("toasts.delete_all_cancelled", { word }) });
        return false;
    }
    if (!(await confirmDialog(t("dialogs.delete_all_last", counts), { title, ok: t("dialogs.delete_all_final"), danger: true }))) return false;
    if (guarded(() => deleteEverything()) === null) return false;
    toasts.success({ message: t("toasts.all_deleted") });
    return true;
}
