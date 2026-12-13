/** Dismissing resolves as cancel. */
import { closeModal, showModal } from "./modal";
import { uiTexts } from "./texts";

export interface DialogTexts {
    title?: string
    ok?: string
    cancel?: string
    /** The confirming button is red: the action destroys something. */
    danger?: boolean
}

const defaults = () => ({ title: uiTexts.confirm(), ok: uiTexts.ok(), cancel: uiTexts.cancel() });

export function confirmDialog(message: string, texts: DialogTexts = {}): Promise<boolean> {
    const { title, ok, cancel } = { ...defaults(), ...texts };
    return new Promise((resolve) => {
        showModal({
            title,
            body: [message],
            buttons: [
                { text: cancel, variant: "secondary", onClick: () => resolve(false) },
                { text: ok, variant: texts.danger ? "danger" : "primary", onClick: () => resolve(true) }
            ],
            onDismiss: () => resolve(false)
        });
    });
}

export interface PromptOptions extends DialogTexts {
    value?: string
    maxLength?: number
    placeholder?: string
    /** Text area; Enter does not submit. */
    multiline?: boolean
}

/** Resolves the trimmed text, or `null` when cancelled. */
export function promptDialog(message: string, options: PromptOptions = {}): Promise<string | null> {
    const { title, ok, cancel } = { ...defaults(), ...options };
    return new Promise((resolve) => {
        const input = document.createElement(options.multiline ? "textarea" : "input");
        if (input instanceof HTMLInputElement) input.type = "text";
        else input.rows = 4;
        input.value = options.value ?? "";
        if (options.maxLength) input.maxLength = options.maxLength;
        if (options.placeholder) input.placeholder = options.placeholder;
        input.spellcheck = false;
        input.className = "dw-input";
        const submit = () => resolve(input.value.trim());
        input.addEventListener("keydown", (event) => {
            if ((event as KeyboardEvent).key !== "Enter" || options.multiline) return;
            event.preventDefault();
            submit();
            closeModal(); // its "dismiss" resolution comes second and is ignored
        });
        const label = document.createElement("p");
        label.textContent = message;
        showModal({
            title,
            body: [label, input],
            buttons: [
                { text: cancel, variant: "secondary", onClick: () => resolve(null) },
                { text: ok, variant: options.danger ? "danger" : "primary", onClick: submit }
            ],
            onDismiss: () => resolve(null)
        });
    });
}

export interface Choice<T> {
    text: string
    value: T
    primary?: boolean
    danger?: boolean
}

/** Resolves the chosen value, or `null` when dismissed. */
export function choiceDialog<T>(message: string, choices: Choice<T>[], title = uiTexts.confirm()): Promise<T | null> {
    return new Promise((resolve) => {
        showModal({
            title,
            body: [message],
            buttons: choices.map((choice) => ({
                text: choice.text,
                variant: choice.danger ? "danger" : choice.primary ? "primary" : "secondary",
                onClick: () => resolve(choice.value)
            })),
            onDismiss: () => resolve(null)
        });
    });
}
