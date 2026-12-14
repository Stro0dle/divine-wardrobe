import { LIMITS } from "@/config";
import { t } from "@/i18n";
import { showModal } from "@/sdk/ui/modal";
import { el } from "@/sdk/ui/screen";
import { DEFAULT_HINT, DIVINE_PADLOCK, isValidPassword, MAX_TIMER, padlockSession, passwordConfig, randomCombination, randomPassword, settingsOf, timerConfig, type TimerConfig } from "@/outfits/padlocks";
import { field, segmentedControl, selectControl, smallButton, switchControl, textInput } from "./forms";

const HOUR = 3_600_000;
const MINUTE = 60_000;
const MINUTE_STEPS = [0, 5, 15, 30, 45];

export function padlockName(lock: string): string {
    if (lock === "keep") return t("padlocks.keep");
    if (lock === "none") return t("padlocks.none");
    // Divine Padlock names its asset; without that mod, its locks still need a name.
    return AssetGet(Player.AssetFamily, "ItemMisc", lock as AssetName)?.Description ?? (lock === DIVINE_PADLOCK ? "Divine Padlock" : lock);
}

interface Part {
    nodes: Node[]
    /** Error text, or null when valid. */
    check: () => string | null
    commit: () => void
}

function combinationPart(): Part {
    const input = textInput(padlockSession.combination, { maxLength: 4, placeholder: "0000" });
    input.inputMode = "numeric";
    const random = smallButton(t("padlocks.random"), () => (input.value = randomCombination()));
    return {
        nodes: [field(t("padlocks.combination"), input, random)],
        check: () => (/^\d{4}$/.test(input.value) ? null : t("padlocks.combination_invalid")),
        commit: () => (padlockSession.combination = input.value)
    };
}

function passwordPart(lock: string): Part {
    const config = passwordConfig(lock);
    const password = textInput(config.password, { maxLength: LIMITS.passwordMax, placeholder: "PASSWORD" });
    const hint = textInput(config.hint === DEFAULT_HINT ? "" : config.hint, { maxLength: LIMITS.hint, placeholder: DEFAULT_HINT, multiline: true });
    const random = smallButton(t("padlocks.random"), () => (password.value = randomPassword()));
    return {
        nodes: [field(t("padlocks.password"), password, random), field(t("padlocks.hint"), hint)],
        check: () => (isValidPassword(password.value.trim()) ? null : t("padlocks.password_invalid", { min: LIMITS.passwordMin, max: LIMITS.passwordMax })),
        // BC uppercases what the unlocker types: a lowercase password could never be opened.
        commit: () => (padlockSession.passwords[lock] = { password: password.value.trim().toUpperCase(), hint: hint.value.trim() || DEFAULT_HINT })
    };
}

function durationLabel(ms: number): string {
    const days = Math.floor(ms / (24 * HOUR));
    const hours = Math.floor((ms % (24 * HOUR)) / HOUR);
    const minutes = Math.round((ms % HOUR) / MINUTE);
    const parts = [days && t("padlocks.days", { count: days }), hours && t("padlocks.hours", { count: hours }), minutes && t("padlocks.minutes", { count: minutes })];
    return parts.filter(Boolean).join(" ");
}

function timerPart(lock: string): Part {
    const max = MAX_TIMER[lock] ?? 4 * HOUR;
    const config: TimerConfig = { ...timerConfig(lock) };
    let hours = Math.min(Math.floor(config.duration / HOUR), max / HOUR);
    let minutes = MINUTE_STEPS.reduce((best, step) => (Math.abs(step - (config.duration % HOUR) / MINUTE) < Math.abs(best - (config.duration % HOUR) / MINUTE) ? step : best));
    const total = el("p", "dw-text dw-text--small");
    const duration = () => hours * HOUR + minutes * MINUTE;
    const render = () => (total.textContent = duration() > 0 ? durationLabel(duration()) : "");
    const hourOptions = Array.from({ length: max / HOUR + 1 }, (_, value) => ({ label: String(value), value }));
    const hourSelect = selectControl(hourOptions, hours, (value) => ((hours = value), render()));
    const minuteSelect = selectControl(MINUTE_STEPS.map((value) => ({ label: String(value), value })), minutes, (value) => ((minutes = value), render()));
    const removal = segmentedControl([
        { label: t("padlocks.removal_keep"), value: false as TimerConfig["removeItem"] },
        { label: t("padlocks.removal_remove"), value: true as TimerConfig["removeItem"] },
        { label: t("padlocks.removal_random"), value: "random" as TimerConfig["removeItem"] }
    ], config.removeItem, (value) => (config.removeItem = value));
    render();
    return {
        nodes: [
            field(t("padlocks.timer"), hourSelect, el("span", "dw-text dw-text--small", t("padlocks.hours_unit")), minuteSelect, el("span", "dw-text dw-text--small", t("padlocks.minutes_unit"))),
            total,
            field(t("padlocks.when_timer_ends"), removal),
            switchControl(t("padlocks.random_input"), config.randomInput, (value) => (config.randomInput = value)),
            switchControl(t("padlocks.show_timer"), config.showTimer, (value) => (config.showTimer = value))
        ],
        check: () => {
            if (duration() < LIMITS.timerMin) return t("padlocks.timer_too_short");
            return duration() > max ? t("padlocks.timer_too_long", { max: durationLabel(max) }) : null;
        },
        commit: () => (padlockSession.timers[lock] = { ...config, duration: duration() })
    };
}

const PARTS = { combination: () => combinationPart(), password: passwordPart, timer: timerPart } as const;

/** Resolves true when the settings were saved. */
export function configurePadlock(lock: string): Promise<boolean> {
    const parts = settingsOf(lock).map((setting) => PARTS[setting](lock));
    if (parts.length === 0) return Promise.resolve(true);
    const error = el("p", "dw-text dw-text--danger");
    return new Promise((resolve) => {
        showModal({
            title: padlockName(lock),
            body: [...parts.flatMap((part) => part.nodes), error],
            buttons: [
                { text: t("common.cancel"), variant: "secondary", onClick: () => resolve(false) },
                {
                    text: t("common.save"),
                    validate: () => {
                        const problem = parts.map((part) => part.check()).find((message) => message !== null) ?? null;
                        error.textContent = problem ?? "";
                        return problem === null;
                    },
                    onClick: () => {
                        parts.forEach((part) => part.commit());
                        resolve(true);
                    }
                }
            ],
            onDismiss: () => resolve(false)
        });
    });
}
