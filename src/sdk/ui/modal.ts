/** Clicks and keystrokes never leak to the BC canvas underneath. */
import { faXmark, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { icon } from "./icons";
import { ensureStyles } from "./styles";
import { uiTexts } from "./texts";

export interface ModalButton {
    text: string
    /** "danger": red, without the theme's icon. Default "primary". */
    variant?: "primary" | "secondary" | "danger"
    onClick?: () => void
    /** Returning false keeps the modal open (invalid form). */
    validate?: () => boolean
}

export interface ModalOptions {
    title: string
    /** Strings are inserted as text. */
    body: (string | Node)[]
    /** Highlights the first paragraph. */
    warning?: boolean
    buttons: ModalButton[]
    /** Cross in the corner; counts as a dismissal. */
    closeButton?: boolean
    /** Buttons share the full width. */
    wideButtons?: boolean
    /** Backdrop click / Escape closes it. Default true. */
    dismissible?: boolean
    /** Extra class on the overlay, to place or tint it. */
    className?: string
    /** Closed without a button (backdrop, Escape, replaced by another modal). */
    onDismiss?: () => void
}

interface OpenModal {
    element: HTMLElement
    onDismiss?: () => void
}

let current: OpenModal | null = null;

/** `mark`: image beside the title; `primaryIcon`: on the main button. */
export interface ModalTheme {
    mark?: string
    primaryIcon?: IconDefinition
}

let theme: ModalTheme = {};

export function setModalTheme(next: ModalTheme): void {
    theme = { ...next };
}

export function isModalOpen(): boolean {
    return current !== null;
}

function close(dismissed: boolean): void {
    const modal = current;
    if (!modal) return;
    current = null;
    modal.element.remove();
    if (dismissed) modal.onDismiss?.();
}

/** Counts as a dismissal. */
export function closeModal(): void {
    close(true);
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

export function showModal(options: ModalOptions): void {
    close(true);
    ensureStyles();
    const dismissible = options.dismissible !== false;
    const overlay = element("div", options.className ? `dw-modal-overlay ${options.className}` : "dw-modal-overlay");
    const modal = element("div", "dw-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.tabIndex = -1;

    const frame = element("div", "dw-modal__frame");
    frame.setAttribute("aria-hidden", "true");
    modal.append(frame);

    const head = element("div", "dw-modal__head");
    const title = element("span", "dw-modal__title", options.title);
    title.id = `dw-modal-title-${Date.now()}`;
    modal.setAttribute("aria-labelledby", title.id);
    head.append(title);
    if (theme.mark) {
        const mark = element("img", "dw-modal__mark");
        mark.src = theme.mark;
        mark.alt = "";
        head.append(mark);
    }
    if (options.closeButton) {
        const cross = element("button", "dw-iconbtn dw-modal__close");
        cross.type = "button";
        cross.setAttribute("aria-label", uiTexts.cancel());
        cross.append(icon(faXmark));
        cross.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            close(true);
        });
        head.append(cross);
    }
    modal.append(head);

    const body = element("div", "dw-modal__body");
    options.body.forEach((content, index) => {
        if (typeof content !== "string") {
            body.append(content);
            return;
        }
        const highlight = options.warning && index === 0;
        body.append(element("p", highlight ? "dw-modal__warning" : "", content));
    });
    modal.append(body);

    const footer = element("div", options.wideButtons ? "dw-modal__foot dw-modal__foot--wide" : "dw-modal__foot");
    for (const button of options.buttons) {
        const variant = button.variant ?? "primary";
        const node = element("button", variant === "secondary" ? "dw-button" : `dw-button dw-button--${variant === "danger" ? "danger-solid" : "primary"}`, button.text);
        node.type = "button";
        if (variant === "primary" && theme.primaryIcon) node.append(icon(theme.primaryIcon));
        node.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (button.validate && !button.validate()) return;
            close(false);
            button.onClick?.();
        });
        footer.append(node);
    }
    modal.append(footer);
    overlay.append(modal);

    overlay.addEventListener("click", (event) => {
        event.stopPropagation();
        if (dismissible && event.target === overlay) close(true);
    });
    // BC listens to the keyboard on the document: keep keystrokes inside the modal.
    for (const type of ["keydown", "keypress", "keyup"] as const) {
        overlay.addEventListener(type, (event) => {
            event.stopPropagation();
            if (type === "keydown" && event.key === "Escape" && dismissible) {
                event.preventDefault();
                close(true);
            }
        });
    }

    document.body.append(overlay);
    current = { element: overlay, onDismiss: options.onDismiss };
    (modal.querySelector("input, textarea") as HTMLElement | null ?? modal).focus();
}
