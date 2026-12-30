import { STUDIO_SCREEN, WARDROBE_SCREEN } from "@/config";
import { isMannequin } from "@/outfits/apply";
import { hook, HookPriority } from "@/sdk/mod";
import { registerLayeringExit } from "./actions";
import { exitExtended, leaveFocusItem } from "./extended";
import { t } from "@/i18n";
import { confirmDialog } from "@/sdk/ui/dialogs";
import { toasts } from "@/sdk/ui/toasts";
import { asCurrent, hasUnsavedChanges, inStudioMode, missingCount, startStudio, stopStudio, studio, studioChanged } from "./state";
import { buildStudio, clickStudio, relayoutStudio, removeStudio, runStudio } from "./StudioScreen";

let requested: string | null = null;

const inStudio = () => (CurrentScreen as string) === STUDIO_SCREEN && studio.dummy !== null;

export function openStudio(outfit: string | null): void {
    requested = outfit;
    void CommonSetScreen("Character", STUDIO_SCREEN as ModuleScreens["Character"]);
}

export function leaveStudio(): void {
    if (studio.mode === "extended") exitExtended();
    if (studio.mode === "layering" && Layering.IsActive()) Layering.Exit();
    stopStudio();
    void CommonSetScreen("Character", WARDROBE_SCREEN as ModuleScreens["Character"]);
}

let confirmingLeave = false;

/** Back button and Escape: unsaved changes are lost on leaving, so ask first. */
async function requestLeave(): Promise<void> {
    if (confirmingLeave) return;
    if (hasUnsavedChanges()) {
        confirmingLeave = true;
        try {
            const leave = await confirmDialog(t("studio.leave_confirm"), { ok: t("studio.leave"), danger: true });
            if (!leave || !inStudio()) return;
        } finally {
            confirmingLeave = false;
        }
    }
    leaveStudio();
}

function load(): void {
    if (studio.mode === "appearance" && studio.dummy) studio.mode = "items";
    else {
        startStudio(requested);
        if (missingCount()) toasts.warning({ message: t("toasts.missing_kept", { count: missingCount() }) });
    }
    requested = null;
    buildStudio(() => void requestLeave());
}

function keyDown(event: KeyboardEvent): boolean {
    if (!CommonKey.IsPressed(event, "Escape")) return false;
    if (studio.mode === "layering" && Layering.IsActive()) Layering.Exit();
    else if (studio.mode === "extended") asCurrent(leaveFocusItem);
    else if (studio.mode === "color") ItemColorFireExit(false);
    else if (studio.mode === "locks") {
        studio.mode = "items";
        studioChanged();
    }
    else if (studio.mode === "items") void requestLeave();
    return true;
}

function registerScreen(): void {
    const screen = window as unknown as Record<string, unknown>;
    screen[`${STUDIO_SCREEN}Background`] = "Dressing";
    screen[`${STUDIO_SCREEN}Load`] = load;
    screen[`${STUDIO_SCREEN}Run`] = runStudio;
    screen[`${STUDIO_SCREEN}Click`] = clickStudio;
    screen[`${STUDIO_SCREEN}Resize`] = relayoutStudio;
    screen[`${STUDIO_SCREEN}KeyDown`] = keyDown;
    screen[`${STUDIO_SCREEN}Unload`] = removeStudio;
    CharacterGetCurrentHandlers[STUDIO_SCREEN] = () => studio.dummy;
    ServerPlayerChatRoom.register({ screen: STUDIO_SCREEN as ScreenName, callback: () => studio.dummy !== null });
}

/** BC's item screens assume a dialog with a real character; these keep them inside the Studio. */
function registerHooks(): void {
    const extended = () => inStudio() && studio.mode === "extended";
    hook("InventoryIsPermissionBlocked", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (extended() && !args[0]?.PermissionItems) args[0] = Player;
        return next(args);
    });
    hook("InventoryCheckLimitedPermission", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (extended() && !args[0]) args[0] = Player;
        return next(args);
    });
    hook("DrawItemPreview", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => (extended() ? undefined : next(args)));
    hook("DrawAssetGroupZone", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (!inStudio()) return next(args);
        if (studio.mode === "extended" || (args[0] === studio.dummy && !studio.drawingZones)) return;
        return next(args);
    });
    hook("DrawCharacter", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (!inStudio() || inStudioMode("appearance")) return next(args);
        const character = args[0];
        if (character !== studio.dummy) return;
        // Drawn as the player: no blindness or tint from her own restraints.
        const isPlayer = character.IsPlayer;
        character.IsPlayer = (() => true) as Character["IsPlayer"];
        try {
            return next(args);
        } finally {
            character.IsPlayer = isPlayer;
        }
    });
    // Upright whatever they sit on (a cushion lowers by 200 and pushed the legs out of the frame).
    hook("CharacterAppearanceSetHeightModifiers", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        const result = next(args);
        const character = args[0];
        if (isMannequin(character)) {
            character.HeightModifier = 0;
            character.HeightRatioProportion = 1;
        }
        return result;
    });
    hook("AppearanceGroupAllowed", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => (inStudioMode("appearance") && args[0] === studio.dummy ? true : next(args)));
    hook("CommonSetScreen", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => (extended() ? Promise.resolve() as ReturnType<typeof next> : next(args)));
    hook("DialogLeave", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (!inStudio()) return next(args);
        if (studio.mode === "extended") exitExtended();
    });
    hook("DialogLeaveFocusItem", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (!inStudio()) return next(args);
        if (studio.mode === "extended") leaveFocusItem();
    });
}

export function registerStudio(): void {
    registerScreen();
    registerHooks();
    registerLayeringExit();
}
