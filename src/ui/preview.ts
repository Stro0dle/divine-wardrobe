import { applyItems, blocksCosplay, isOwnCharacter, markMannequin, markOwnDummy, normalizeItem, refreshPreview, shouldApplyGroup } from "@/outfits/apply";
import { padlockSession } from "@/outfits/padlocks";
import { session } from "@/outfits/session";
import { outfitItems, type Outfit } from "@/storage/store";
import { logger } from "@/sdk/log";

let character: Character | null = null;
let shown: { target: Character; outfit: string | null; key: string } | null = null;
export interface DraftChoices {
    toggles: ReadonlySet<string>
    lockSkips: ReadonlySet<string>
    takeOff: ReadonlySet<string>
}

let draft: (DraftChoices & { outfit: string }) | null = null;

const NONE: ReadonlySet<string> = new Set();

/** Choices being edited ("Choose items"): the preview follows them before they are kept. */
export function previewToggles(outfit: string, choices: DraftChoices | null): void {
    draft = choices ? { outfit, ...choices } : null;
}

const togglesOf = (outfit: Outfit): ReadonlySet<string> =>
    (draft?.outfit === outfit.name ? draft.toggles : session.toggles.get(outfit.name)) ?? NONE;

const lockSkipsOf = (outfit: Outfit): ReadonlySet<string> =>
    (draft?.outfit === outfit.name ? draft.lockSkips : session.lockSkips.get(outfit.name)) ?? NONE;

const takeOffOf = (outfit: Outfit): ReadonlySet<string> =>
    (draft?.outfit === outfit.name ? draft.takeOff : session.takeOff.get(outfit.name)) ?? NONE;

function previewCharacter(): Character {
    if (!character) {
        character = CharacterLoadSimple("DivineWardrobe_Preview");
        markMannequin(character);
    }
    return character;
}

/** Player's arousal settings, meter off: drawn as the player, "Edged" items make BC and meter mods (WCE, ECHS...) read arousal zones, which crashed on a simple character. */
export function mirrorArousal(source: Partial<ArousalSettingsType> | undefined): ArousalSettingsType {
    const settings = structuredClone(source ?? {});
    return {
        ...settings,
        Zone: typeof settings.Zone === "string" ? settings.Zone : "",
        Activity: typeof settings.Activity === "string" ? settings.Activity : "",
        Fetish: typeof settings.Fetish === "string" ? settings.Fetish : "",
        Active: "Inactive",
        Progress: 0,
        ProgressTimer: 0,
        VibratorLevel: 0,
        OrgasmTimer: 0,
        OrgasmStage: 0
    } as ArousalSettingsType;
}

/** Dresses the preview like `target`, without expressions reacting to items. */
function copyLook(preview: Character, target: Character): void {
    preview.ArousalSettings = mirrorArousal(Player.ArousalSettings);
    // A copy, not a change: BC's permission checks would drop her hair, body and locks.
    preview.Appearance = ServerAppearanceBundle(target.Appearance).flatMap((item) => ServerBundledItemToAppearanceItem(target.AssetFamily, item) ?? []);
    preview.ActivePose = [...(target.ActivePose ?? [])];
    preview.HeightRatio = target.HeightRatio;
    preview.OnlineSharedSettings = { ...(target.OnlineSharedSettings ?? {}), ItemsAffectExpressions: false } as CharacterOnlineSharedSettings;
    if (isOwnCharacter(target)) markOwnDummy(preview);
}

function itemKey(item: Item): string {
    try {
        return JSON.stringify([item.Asset.Group?.Name, item.Asset.Name, item.Color, item.Difficulty, item.Property]);
    } catch {
        return item.Asset.Name;
    }
}

/** Add-ons can add their items after the first preview: it is then rebuilt with them. */
const assetCount = () => (typeof Asset === "undefined" ? 0 : Asset.length);

const lookKey = (target: Character, outfit: Outfit | null) =>
    `${assetCount()}|${target.Appearance.map(itemKey).join(",")}|${outfit?.name ?? ""}|${outfit ? [...togglesOf(outfit)].join(",") : ""}|${padlockSession.choice}|${outfit ? [...lockSkipsOf(outfit)].join(",") : ""}|${outfit ? [...takeOffOf(outfit)].join(",") : ""}`;

/** `target` wearing `outfit` (its slot choices included), or as is when `outfit` is null. Rebuilt only when something changed. */
export function previewOf(target: Character, outfit: Outfit | null): Character {
    const preview = previewCharacter();
    const key = lookKey(target, outfit);
    if (shown?.target === target && shown.outfit === (outfit?.name ?? null) && shown.key === key) return preview;
    shown = { target, outfit: outfit?.name ?? null, key };
    try {
        copyLook(preview, target);
        const items = outfit ? outfitItems(outfit) : null;
        if (outfit && items) {
            applyItems(preview, items.map(normalizeItem), {
                shouldApply: shouldApplyGroup(isOwnCharacter(target), togglesOf(outfit), !!outfit.isHairOnly, blocksCosplay(target)),
                padlock: padlockSession.choice,
                skipLocks: lockSkipsOf(outfit),
                takeOff: takeOffOf(outfit),
                refresh: "preview"
            });
        } else {
            refreshPreview(preview);
        }
    } catch (error) {
        logger.warn("Preview failed:", error);
    }
    return preview;
}

/** Drawn as the player: her own blindfold or tint must not hide the preview. */
export function drawPreview(target: Character, outfit: Outfit | null, x: number, y: number, zoom: number): void {
    const preview = previewOf(target, outfit);
    const isPlayer = preview.IsPlayer;
    preview.IsPlayer = (() => true) as Character["IsPlayer"];
    try {
        DrawCharacter(preview, x, y, zoom, true);
    } finally {
        preview.IsPlayer = isPlayer;
    }
}

/** Forces the next {@link previewOf} to rebuild (after wearing, saving...). */
export function invalidatePreview(): void {
    shown = null;
}
