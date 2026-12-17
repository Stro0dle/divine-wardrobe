import { COMMAND, MOD_NAME, STUDIO_SCREEN, WARDROBE_SCREEN } from "@/config";
import { t } from "@/i18n";
import { hook, HookPriority } from "@/sdk/mod";
import { closeScreens, currentScreen, openScreen } from "@/sdk/ui/screen";
import { session } from "@/outfits/session";
import { openStudio } from "@/studio/open";
import { invalidatePreview } from "./preview";
import { WardrobeScreen } from "./WardrobeScreen";

type Place = [module: ModuleType, screen: string];

let target: Character | null = null;
let returnTo: Place | null = null;

const BUTTON_ID = "divine-wardrobe-button";
const BUTTON_BOX = [145, 905, 60, 60] as const;

function placeToReturn(): Place {
    if (ChatRoomData !== null) return ["Online", "ChatRoom"];
    return [CurrentModule, CurrentScreen];
}

export async function openWardrobe(character: Character): Promise<void> {
    const ours = [WARDROBE_SCREEN, STUDIO_SCREEN] as string[];
    if (!ours.includes(CurrentScreen)) {
        returnTo = placeToReturn();
        // A new opening shows the character as she is, not the last outfit looked at.
        session.focused = null;
    }
    target = character;
    invalidatePreview();
    await CommonSetScreen("Character", WARDROBE_SCREEN as ModuleScreens["Character"]);
    if (CurrentCharacter) DialogLeave();
}

export function leaveWardrobe(): void {
    target = null;
    const [module, screen] = returnTo ?? (ChatRoomData !== null ? ["Online", "ChatRoom"] : ["Room", "MainHall"]);
    returnTo = null;
    void CommonSetScreen(module, screen as never);
}

/** The wardrobe's character, while it is open or the Studio is. */
export const wardrobeTarget = () => target;

function registerScreen(): void {
    const screen = window as unknown as Record<string, unknown>;
    screen[`${WARDROBE_SCREEN}Background`] = "Sheet";
    screen[`${WARDROBE_SCREEN}Load`] = () => {
        if (!target) return leaveWardrobe();
        openScreen(new WardrobeScreen(target, leaveWardrobe, openStudio));
    };
    screen[`${WARDROBE_SCREEN}Run`] = () => currentScreen()?.run();
    screen[`${WARDROBE_SCREEN}Click`] = () => currentScreen()?.click();
    screen[`${WARDROBE_SCREEN}Resize`] = () => currentScreen()?.relayout();
    screen[`${WARDROBE_SCREEN}Unload`] = () => closeScreens();

    ServerPlayerChatRoom.register({ screen: WARDROBE_SCREEN as ScreenName, callback: () => currentScreen() instanceof WardrobeScreen });
}

/**
 * Our screens have no CSV text file. Hand back an empty, already loaded text cache:
 * CommonSetScreen awaits its `loadedPromise` and logs an error when there is none.
 */
function skipTexts(): void {
    const ours = [WARDROBE_SCREEN, STUDIO_SCREEN] as string[];
    const noTexts = { cache: {}, loadedPromise: Promise.resolve(), get: (key: string) => key } as unknown as TextCache;
    hook("TextLoad", HookPriority.OVERRIDE_BEHAVIOR, (args, next) => {
        if (ours.includes(args[0] || CurrentScreen)) return noTexts;
        return next(args);
    });
}

function dialogButton(): void {
    hook("DialogDraw", HookPriority.ADD_BEHAVIOR, (args, next) => {
        const result = next(args);
        const shown = DialogMenuMode === "items" || DialogMenuMode === "dialog";
        const button = document.getElementById(BUTTON_ID);
        if (!shown) button?.remove();
        else if (button) ElementPositionFixed(button, ...BUTTON_BOX);
        else if (CurrentCharacter) addDialogButton(CurrentCharacter);
        return result;
    });
    hook("DialogLeave", HookPriority.OBSERVE, (args, next) => {
        document.getElementById(BUTTON_ID)?.remove();
        return next(args);
    });
}

function addDialogButton(character: Character): void {
    const button = ElementButton.Create(BUTTON_ID, () => void openWardrobe(character), {
        image: "Icons/Dress.png",
        tooltip: MOD_NAME,
        tooltipPosition: "right"
    });
    button.style.zIndex = "2000";
    (document.getElementById("dialog") ?? document.body).append(button);
    ElementPositionFixed(button, ...BUTTON_BOX);
}

/** Member number, exact nickname, first name, then part of a nickname. */
export function findTarget(input: string): Character | null | "ambiguous" {
    const text = input.trim().toLowerCase();
    if (!text) return Player;
    const room = ChatRoomCharacter ?? [];
    if (/^\d+$/.test(text)) return room.find((character) => character.MemberNumber === Number(text)) ?? null;
    const nickname = (character: Character) => CharacterNickname(character).toLowerCase();
    const tests = [
        (character: Character) => nickname(character) === text,
        (character: Character) => nickname(character).split(" ")[0] === text,
        (character: Character) => nickname(character).includes(text)
    ];
    for (const test of tests) {
        const found = room.filter(test);
        if (found.length === 1) return found[0];
        if (found.length > 1) return "ambiguous";
    }
    return null;
}

function command(): void {
    CommandCombine({
        Tag: COMMAND,
        Description: t("command.description"),
        Action: (args) => {
            const found = findTarget(args);
            if (found === "ambiguous") return ChatRoomSendLocal(t("command.ambiguous", { name: args.trim() }), 10000);
            if (!found) return ChatRoomSendLocal(t("command.not_found"), 10000);
            void openWardrobe(found);
        }
    });
}

export function registerWardrobe(): void {
    registerScreen();
    skipTexts();
    dialogButton();
    command();
}
