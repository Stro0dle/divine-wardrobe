import { MAIN_FOLDER, STUDIO_SCREEN } from "@/config";
import { t } from "@/i18n";
import { choiceDialog, confirmDialog, promptDialog } from "@/sdk/ui/dialogs";
import { showModal } from "@/sdk/ui/modal";
import { el } from "@/sdk/ui/screen";
import { toasts } from "@/sdk/ui/toasts";
import { decodeCode, encodeItems } from "@/outfits/codes";
import { findOutfit, saveOutfit } from "@/outfits/library";
import { session } from "@/outfits/session";
import { copyText, guarded, saveCurrent } from "@/ui/actions";
import { COLOR_BOX, borrowIsPlayer, equipped, forgetMissingRestraints, importItems, markSaved, resetToBlank, studio, studioChanged, studioItems } from "./state";

export async function saveFromStudio(): Promise<void> {
    const dummy = studio.dummy;
    if (!dummy) return;
    const editing = session.studio.editing ? findOutfit(session.studio.editing) : null;
    const choice = editing
        ? await choiceDialog<"new" | "overwrite">(t("studio.save_editing", { name: editing.name }), [
            { text: t("studio.save_as_new"), value: "new" },
            { text: t("studio.overwrite"), value: "overwrite", primary: true }
        ])
        : "new";
    if (!choice) return;
    if (choice === "overwrite" && editing) {
        if (guarded(() => saveOutfit(editing.name, editing.folder ?? MAIN_FOLDER, studioItems())) === null) return;
        markSaved();
        toasts.success({ message: t("toasts.outfit_replaced", { name: editing.name }) });
        return;
    }
    const name = await saveCurrent(dummy, studioItems);
    if (!name) return;
    markSaved();
    session.studio.editing = name;
    studioChanged();
}

export function copyCode(): void {
    if (studio.dummy) copyText(encodeItems(studioItems()), t("toasts.code_copied"));
}

export async function importIntoStudio(): Promise<void> {
    const code = await promptDialog(t("dialogs.paste_code"), { title: t("studio.import_code"), multiline: true, placeholder: t("dialogs.code_placeholder") });
    if (!code || !studio.dummy) return;
    const decoded = decodeCode(code);
    if ("error" in decoded) {
        toasts.error({ message: t(`codes.${decoded.error}`) });
        return;
    }
    const missing = importItems(studio.dummy, decoded.items);
    toasts.success({ message: t("toasts.studio_imported", { count: decoded.items.length - missing }) });
    if (missing) toasts.warning({ message: t("toasts.missing_kept", { count: missing }) });
    studioChanged();
}

export async function clearRestraints(): Promise<void> {
    const dummy = studio.dummy;
    if (!dummy || !(await confirmDialog(t("studio.clear_confirm")))) return;
    const groups = dummy.Appearance.filter((item) => item.Asset.Group.IsItem()).map((item) => item.Asset.Group.Name);
    InventoryRemove(dummy, groups);
    forgetMissingRestraints();
    session.studio.workInProgress = null;
    CharacterRefresh(dummy, false);
    studioChanged();
}

export async function newOutfit(): Promise<void> {
    const editing = session.studio.editing;
    if (editing && !(await confirmDialog(t("studio.new_confirm", { name: editing })))) return;
    resetToBlank();
    studioChanged();
}

export function openColors(): void {
    const item = equipped();
    if (!item || !studio.dummy) return;
    studio.mode = "color";
    void ItemColorLoad(studio.dummy, item, ...COLOR_BOX);
    ItemColorOnExit((_character, _item, save) => {
        studio.mode = "items";
        if (save && studio.dummy) CharacterRefresh(studio.dummy, false);
        studioChanged();
    });
}

export function openLayering(): void {
    const item = equipped();
    if (!item || !studio.dummy) return;
    studio.mode = "layering";
    void Layering.Init(item, studio.dummy);
}

/** Back from layering: registered once, for this screen only (BC has no way to remove it). */
export function registerLayeringExit(): void {
    Layering.RegisterExitCallbacks({
        screen: STUDIO_SCREEN,
        callback: () => {
            if (studio.mode !== "layering") return;
            studio.mode = "items";
            if (studio.dummy) CharacterRefresh(studio.dummy, false);
            studioChanged();
        }
    });
}

export function openAppearance(): void {
    const dummy = studio.dummy;
    if (!dummy) return;
    studio.mode = "appearance";
    borrowIsPlayer(true);
    const forceUp = CharacterAppearanceForceUpCharacter;
    CharacterAppearanceForceUpCharacter = -1;
    CharacterAppearanceLoadCharacter(dummy, (accepted) => {
        borrowIsPlayer(false);
        CharacterAppearanceForceUpCharacter = forceUp;
        if (accepted && studio.dummy) CharacterRefresh(studio.dummy, false);
        void CommonSetScreen("Character", STUDIO_SCREEN as ModuleScreens["Character"]);
    });
}

export function showHelp(): void {
    const list = el("ul", "dw-help");
    for (const key of ["zones", "blocked", "locks", "dogs", "save", "appearance", "codes", "clear", "new"]) list.append(el("li", "", t(`studio.help_${key}`)));
    showModal({ title: t("studio.help"), body: [list], buttons: [{ text: t("common.ok"), variant: "primary" }], closeButton: true });
}
