import { LIMITS } from "@/config";

/** "keep" leaves each item's own lock, "none" removes locks, anything else is a lock asset name. */
export type PadlockChoice = "keep" | "none" | string;

const BASE_PADLOCKS = [
    "MetalPadlock", "ExclusivePadlock", "TimerPadlock", "MistressPadlock", "MistressTimerPadlock", "IntricatePadlock",
    "HighSecurityPadlock", "CombinationPadlock", "SafewordPadlock", "PasswordPadlock", "TimerPasswordPadlock"
];

/**
 * Divine Padlock (a separate mod): picked by its own lock asset, worn as a BC base lock marked `UltimatePadlock`.
 * Its settings (keyholders, timer...) live in that mod, not on the item.
 */
export const DIVINE_PADLOCK = "UltimatePadlock";
const DIVINE_MARKER = "UltimatePadlock";
const DIVINE_BASE_LOCKS = new Set(["ExclusivePadlock", "LoversPadlock", "OwnerPadlock", "MistressPadlock"]);

export const LOCK_PROPERTIES = [
    "LockedBy", "LockMemberNumber", "LockMemberName", "LockMessage", "EnableRandomInput", "RemoveItem", "ShowTimer",
    "CombinationNumber", "Password", "Hint", "LockSet", "LockPickSeed", "MemberNumberList", "RemoveTimer", "MemberNumberListKeys", DIVINE_MARKER
] as const;

/** The lock a saved item carries: `DIVINE_PADLOCK` for a marked base lock, else BC's `LockedBy`. */
export function savedLockName(property: ItemProperties | undefined): string | undefined {
    const lock = property?.LockedBy;
    if (!lock) return undefined;
    return (property as Record<string, unknown>)[DIVINE_MARKER] === true && DIVINE_BASE_LOCKS.has(lock) ? DIVINE_PADLOCK : lock;
}

const divinePadlockLoaded = () => typeof AssetGet === "function" && !!AssetGet("Female3DCG", "ItemMisc", DIVINE_PADLOCK as AssetName);

/** Divine Padlock locks the player, and others running it (it shares its state on their character). */
export function acceptsDivinePadlock(target: Character): boolean {
    if (!divinePadlockLoaded()) return false;
    const runsIt = target.IsPlayer() || !!(target as { UltimatePadlock?: unknown }).UltimatePadlock;
    // Divine Padlock answers this check with its own rule (who may lock whom).
    return runsIt && !InventoryIsPermissionBlocked(target, DIVINE_PADLOCK as AssetName, "ItemMisc");
}

export interface TimerConfig {
    /** Milliseconds. */
    duration: number
    removeItem: boolean | "random"
    randomInput: boolean
    showTimer: boolean
}

export interface PasswordConfig {
    password: string
    hint: string
}

type Setting = "combination" | "password" | "timer";

const SETTINGS: Record<string, Setting[]> = {
    CombinationPadlock: ["combination"],
    PasswordPadlock: ["password"],
    SafewordPadlock: ["password"],
    MistressTimerPadlock: ["timer"],
    LoversTimerPadlock: ["timer"],
    TimerPasswordPadlock: ["password", "timer"]
};

export const DEFAULT_HINT = "Take a guess...";

/** Longest timer BC allows per lock, in milliseconds. */
export const MAX_TIMER: Record<string, number> = {
    MistressTimerPadlock: 4 * 3_600_000,
    TimerPasswordPadlock: 4 * 3_600_000,
    LoversTimerPadlock: 7 * 24 * 3_600_000
};

const DEFAULT_TIMER: TimerConfig = { duration: LIMITS.timerMin, removeItem: true, randomInput: true, showTimer: true };

/** Session only, like BC's own lock screens. */
export const padlockSession = {
    choice: "keep" as PadlockChoice,
    combination: "0000",
    passwords: {} as Record<string, PasswordConfig>,
    timers: {} as Record<string, TimerConfig>
};

export const needsSettings = (lock: PadlockChoice) => lock in SETTINGS;
export const settingsOf = (lock: PadlockChoice): Setting[] => SETTINGS[lock] ?? [];

export function passwordConfig(lock: string): PasswordConfig {
    return padlockSession.passwords[lock] ?? { password: "PASSWORD", hint: DEFAULT_HINT };
}

export function timerConfig(lock: string): TimerConfig {
    return padlockSession.timers[lock] ?? DEFAULT_TIMER;
}

const isLockAllowed = (target: Character, lock: string) => {
    const permission = target.PermissionItems?.[`ItemMisc/${lock}` as keyof typeof target.PermissionItems];
    return permission?.Permission !== "Block" && permission?.Permission !== "Limited";
};

/** Choices offered for `target`: base locks it accepts, plus lover and owner locks when allowed. */
export function padlockChoices(target: Character): PadlockChoice[] {
    const locks = [...BASE_PADLOCKS];
    if (DialogCanUseLoverLockOn(target)) locks.push("LoversPadlock", "LoversTimerPadlock");
    if (DialogCanUseOwnerLockOn(target)) locks.push("OwnerPadlock");
    const divine = acceptsDivinePadlock(target) ? [DIVINE_PADLOCK] : [];
    return ["keep", "none", ...divine, ...locks.filter((lock) => isLockAllowed(target, lock))];
}

/** Lock settings of `lock` from the session configuration, ready to merge into item properties. */
export function lockSettings(lock: string): ItemProperties {
    const settings: Record<string, unknown> = {};
    for (const setting of settingsOf(lock)) {
        if (setting === "combination") settings.CombinationNumber = padlockSession.combination;
        if (setting === "password") Object.assign(settings, passwordSettings(passwordConfig(lock)));
        if (setting === "timer") Object.assign(settings, timerSettings(timerConfig(lock)));
    }
    return settings as ItemProperties;
}

/** BC treats a password lock placed by the player as unset without LockSet, and shows its setup screen. */
function passwordSettings(config: PasswordConfig): Record<string, unknown> {
    return { Password: config.password, Hint: config.hint || DEFAULT_HINT, LockSet: true };
}

function timerSettings(config: TimerConfig): Record<string, unknown> {
    const removeItem = config.removeItem === "random" ? Math.random() < 0.4 : config.removeItem;
    const settings: Record<string, unknown> = { RemoveItem: removeItem, EnableRandomInput: config.randomInput, ShowTimer: config.showTimer };
    if (config.duration > 0) settings.RemoveTimer = CurrentTime + config.duration;
    return settings;
}

export function stripLock(property: ItemProperties): ItemProperties {
    const copy = { ...property } as Record<string, unknown>;
    for (const key of LOCK_PROPERTIES) delete copy[key];
    const effects = (copy.Effect as EffectName[] | undefined)?.filter((effect) => effect !== "Lock");
    if (effects?.length) copy.Effect = effects;
    else delete copy.Effect;
    return copy as ItemProperties;
}

/** `property` with the padlock choice applied, for codes; undefined when nothing is left. */
export function withPadlock(property: ItemProperties | undefined, choice: PadlockChoice, lockable: boolean): ItemProperties | undefined {
    if (choice === "keep") return property;
    if (choice === "none" || !lockable) {
        if (!property) return undefined;
        const stripped = stripLock(property);
        return Object.keys(stripped).length ? stripped : undefined;
    }
    const base = stripLock(property ?? {});
    // In a code, a Divine Padlock is what that mod sends itself: an exclusive padlock with its marker.
    const divine = choice === DIVINE_PADLOCK;
    return {
        ...base,
        Effect: [...(base.Effect ?? []), "Lock"],
        LockedBy: (divine ? "ExclusivePadlock" : choice) as AssetLockType,
        LockMemberNumber: Player.MemberNumber,
        ...(divine ? { [DIVINE_MARKER]: true } : lockSettings(choice))
    };
}

/** Locks a worn item with BC's InventoryLock, then writes the session settings. */
export function lockWornItem(target: Character, item: Item, lock: string): void {
    if (!InventoryDoesItemAllowLock(item)) return;
    InventoryLock(target, item, lock as AssetLockType, Player, false);
    if (item.Property) Object.assign(item.Property, lockSettings(lock));
}

const CONSONANTS = "BDFGKLMNPRSTVZ";
const VOWELS = "AEIOU";
const pick = (letters: string) => letters[Math.floor(Math.random() * letters.length)];

/** Pronounceable, A-Z only (BC's password rule), 4 to 7 letters. */
export function randomPassword(): string {
    const pairs = 2 + Math.floor(Math.random() * 2);
    let password = "";
    for (let i = 0; i < pairs; i++) password += pick(CONSONANTS) + pick(VOWELS);
    return Math.random() < 0.5 ? password + pick(CONSONANTS) : password;
}

export function randomCombination(): string {
    return Math.floor(Math.random() * 10000).toString().padStart(4, "0");
}

export const isValidPassword = (password: string) =>
    password.length >= LIMITS.passwordMin && password.length <= LIMITS.passwordMax && /^[A-Z]+$/i.test(password);
