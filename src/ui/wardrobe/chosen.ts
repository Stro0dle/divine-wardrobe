import { MAIN_FOLDER } from "@/config";
import { t } from "@/i18n";
import { el } from "@/sdk/ui/screen";
import { toasts } from "@/sdk/ui/toasts";
import { outfitItems, type Outfit } from "@/storage/store";
import { findOutfit } from "@/outfits/library";
import { needsSettings, padlockChoices, padlockSession, type PadlockChoice } from "@/outfits/padlocks";
import { copyChoiceCount, session, toggleCount } from "@/outfits/session";
import { isOwnCharacter } from "@/outfits/apply";
import { canDress, copyText, folderLabel, outfitMeta, outfitShareCode, remove, rename, saveFilteredCopy, wear } from "../actions";
import { armoireIcon } from "../armoireIcons";
import { configurePadlock, padlockName } from "../padlockDialog";
import { openSlotOptions } from "../slotOptions";
import { button, iconButton, touchOnly } from "./widgets";

export function focusedOutfit(): Outfit | null {
    return session.focused ? findOutfit(session.focused) : null;
}

export interface ChosenHost {
    readonly target: Character
    studio(outfit: string | null): void
    refresh(): void
    redraw(): void
    exit(): void
}

/** The chosen outfit's card, beside the rack. */
export class ChosenCard {
    public confirming = false;

    public constructor(private readonly host: ChosenHost) {}

    public render(column: HTMLElement): void {
        const card = el("div", "dw-chosen__card dw-paper");
        const outfit = focusedOutfit();
        if (!outfit) this.confirming = false;
        if (outfit) this.chosenOutfit(card, outfit);
        else {
            card.append(
                el("p", "dw-chosen__none", t("outfits.none_title")),
                el("p", "dw-chosen__text", t(touchOnly() ? "outfits.pick_one_touch" : "outfits.pick_one")),
                button("dw-btn dw-btn--line", t("outfits.open_studio"), "palette", () => this.host.studio(null)),
                this.padlockRow()
            );
        }
        column.replaceChildren(card, el("p", "dw-chosen__hint", t(touchOnly() ? "outfits.hover_hint_touch" : "outfits.hover_hint")));
    }

    /** Wearing always asks first: the chosen outfit's card turns into the question. */
    public askWear(name: string): void {
        session.focused = name;
        this.confirming = true;
        this.host.refresh();
    }

    private async afterAsync(action: Promise<unknown>): Promise<void> {
        await action;
        this.host.refresh();
    }

    private chosenOutfit(card: HTMLElement, outfit: Outfit): void {
        const target = this.host.target;
        const row = el("div", "dw-chosen__row");
        row.append(
            el("p", "dw-kicker", t("outfits.chosen")),
            iconButton("dw-round", "pen", t("outfits.rename"), () => void this.afterAsync(rename(outfit))),
            iconButton("dw-round", "copy", t("outfits.copy_code"), () => copyText(outfitShareCode(outfit), t("toasts.code_copied"))),
            iconButton("dw-round dw-round--danger", "trash", t("common.delete"), () => void this.afterAsync(remove([outfit.name]))),
            iconButton("dw-round", "close", t("outfits.unchoose"), () => {
                session.focused = null;
                this.confirming = false;
                this.host.refresh();
            })
        );
        const name = el("h2", "dw-chosen__name", outfit.name);
        const where = el("p", "dw-chosen__where", t("outfits.in_drawer", { folder: folderLabel(outfit.folder ?? MAIN_FOLDER), meta: outfitMeta(outfit) }));
        card.append(row, name, where, el("div", "dw-chosen__rule"));

        const allowed = canDress(target);
        if (this.confirming && allowed) card.append(this.confirmBox(outfit));
        else {
            const wearButton = button("dw-btn dw-btn--gold dw-chosen__wear", t("outfits.wear"), "dress", () => this.askWear(outfit.name));
            wearButton.disabled = !allowed;
            card.append(wearButton);
        }

        const count = toggleCount(outfit.name);
        const pair = el("div", "dw-chosen__pair");
        const pieces = button("dw-btn dw-btn--line", count ? t("outfits.options_count", { count }) : t("outfits.options"), "sliders", () => void this.slotOptions(outfit));
        pieces.title = t("outfits.options_hint");
        pair.append(pieces, button("dw-btn dw-btn--line", t("outfits.studio"), "palette", () => this.host.studio(outfit.name)));
        card.append(pair);
        if (copyChoiceCount(outfit.name)) card.append(button("dw-btn dw-btn--line", t("outfits.filtered_copy"), "save", () => void this.afterAsync(saveFilteredCopy(target, outfit))));
        card.append(this.padlockRow(), el("p", "dw-chosen__note", t(allowed ? "outfits.locked_note" : "outfits.no_permission")));
    }

    private confirmBox(outfit: Outfit): HTMLElement {
        const target = this.host.target;
        const box = el("div", "dw-confirm");
        box.setAttribute("role", "group");
        const question = isOwnCharacter(target) ? t("outfits.confirm_own") : t("outfits.confirm_other", { target: CharacterNickname(target) });
        box.setAttribute("aria-label", question);
        const count = toggleCount(outfit.name);
        const note = count ? `${t("outfits.confirm_note")} ${t("outfits.confirm_choices", { count })}` : t("outfits.confirm_note");
        const buttons = el("div", "dw-confirm__buttons");
        const cancel = button("dw-btn dw-btn--ghost", t("common.cancel"), undefined, () => {
            this.confirming = false;
            this.host.redraw();
        });
        const ok = button("dw-btn dw-btn--gold", t("outfits.confirm_ok"), undefined, () => this.wear(outfit));
        buttons.append(cancel, ok);
        const pick = el("button", "dw-confirm__pick", t("outfits.confirm_pick"));
        pick.type = "button";
        pick.title = t("outfits.options_hint");
        pick.addEventListener("click", () => void this.slotOptions(outfit, true));
        box.append(el("p", "dw-confirm__ask", question), el("p", "dw-confirm__note", note), pick, buttons);
        queueMicrotask(() => ok.focus({ preventScroll: true }));
        return box;
    }

    private padlockRow(): HTMLElement {
        const row = el("label", "dw-lockrow");
        const select = el("select", "dw-pick");
        const choices = padlockChoices(this.host.target);
        if (!choices.includes(padlockSession.choice)) padlockSession.choice = "keep";
        for (const choice of choices) {
            const option = el("option", "", padlockName(choice));
            option.value = choice;
            option.selected = choice === padlockSession.choice;
            select.append(option);
        }
        select.addEventListener("change", () => void this.choosePadlock(select.value));
        row.append(armoireIcon("lock"), el("span", "dw-lockrow__label", t("outfits.padlock")), select);
        if (needsSettings(padlockSession.choice)) {
            row.append(iconButton("dw-round", "gear", t("padlocks.settings"), () => void configurePadlock(padlockSession.choice)));
        }
        return row;
    }

    private async choosePadlock(choice: PadlockChoice): Promise<void> {
        const previous = padlockSession.choice;
        padlockSession.choice = choice;
        if (needsSettings(choice) && !(await configurePadlock(choice))) padlockSession.choice = previous;
        this.host.refresh();
    }

    /** From the wear question (`fromConfirm`), the question stays open after. */
    private async slotOptions(outfit: Outfit, fromConfirm = false): Promise<void> {
        const items = outfitItems(outfit);
        if (!items) {
            toasts.error({ message: t("toasts.outfit_unreadable") });
            return;
        }
        this.confirming = fromConfirm;
        await openSlotOptions(this.host.target, outfit.name, items as unknown as Record<string, unknown>[]);
        this.host.refresh();
    }

    private wear(outfit: Outfit): void {
        this.confirming = false;
        if (wear(this.host.target, outfit)) this.host.exit();
        else this.host.refresh();
    }
}
