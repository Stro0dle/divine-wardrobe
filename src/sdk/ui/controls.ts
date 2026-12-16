/** Control builders: each returns an unmounted element; per-frame refreshers go into `scope`. */
import { attachTooltip, DISABLED_ATTR, el, isDisabledElement, safely } from "./dom";
import type { ButtonOptions, InputOptions, RowOptions, SectionOptions, SegmentedOptions, SelectOptions, TextOptions, ToggleOptions } from "./options";
import type { Scope } from "./scope";

export function watchDisabled(scope: Scope, element: HTMLElement, disabled: (() => boolean) | undefined, apply?: (disabled: boolean) => void): void {
    if (!disabled) return;
    let last: boolean | null = null;
    const refresh = () => {
        const value = safely(() => !!disabled(), true);
        if (value === last) return;
        last = value;
        element.setAttribute(DISABLED_ATTR, String(value));
        apply?.(value);
    };
    refresh();
    scope.refreshers.push(refresh);
}

export function buildButton(scope: Scope, options: ButtonOptions): HTMLElement {
    const element = document.createElement(options.href ? "a" : "button") as HTMLAnchorElement | HTMLButtonElement;
    element.className = `dw-button dw-button--${options.variant ?? "secondary"}`;
    if (element instanceof HTMLButtonElement) element.type = "button";
    else {
        element.href = options.href!;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
    }
    if (options.icon) {
        if (typeof options.icon === "string") {
            const img = el("img");
            img.src = options.icon;
            img.alt = "";
            element.append(img);
        } else {
            element.append(options.icon);
        }
        if (!options.text) element.classList.add("dw-button--icon");
    }
    if (options.text) element.append(el("span", "dw-button__label", options.text));
    attachTooltip(element, options.tooltip);
    element.addEventListener("click", (event) => {
        if (isDisabledElement(element)) {
            event.preventDefault();
            return;
        }
        if (!options.href) options.onClick?.();
    });
    watchDisabled(scope, element, options.disabled);
    return element;
}

export function buildText(options: TextOptions): HTMLElement {
    const element = el(options.tag ?? "p", `dw-text${options.tone ? ` dw-text--${options.tone}` : ""}`, options.text);
    if (options.align) element.style.textAlign = options.align;
    return element;
}

export function buildInput(scope: Scope, options: InputOptions): HTMLInputElement | HTMLTextAreaElement {
    const element = options.multiline ? el("textarea", "dw-input") : el("input", "dw-input");
    if (element instanceof HTMLInputElement) {
        element.type = options.type ?? "text";
        if (options.inputMode) element.inputMode = options.inputMode;
    }
    element.value = options.value ?? "";
    if (options.placeholder) element.placeholder = options.placeholder;
    if (options.maxLength !== undefined) element.maxLength = options.maxLength;
    element.spellcheck = false;
    if (options.onInput) element.addEventListener("input", () => options.onInput!(element.value));
    if (options.onChange) element.addEventListener("change", () => options.onChange!(element.value));
    watchDisabled(scope, element, options.disabled, (disabled) => {
        element.disabled = disabled;
    });
    return element;
}

export function buildToggle(scope: Scope, options: ToggleOptions): HTMLElement {
    const element = el("div", "dw-switch");
    element.setAttribute("role", "switch");
    element.tabIndex = 0;
    const texts = el("div", "dw-switch__texts");
    texts.append(el("p", "dw-switch__label", options.label));
    if (options.description) texts.append(el("p", "dw-switch__description", options.description));
    element.append(texts, el("span", "dw-switch__track"));

    const read = typeof options.checked === "function" ? options.checked : null;
    let checked = read ? safely(read, false) : (options.checked as boolean);
    const render = () => {
        if (read) checked = safely(read, checked);
        element.setAttribute("aria-checked", String(checked));
    };
    const flip = () => {
        if (isDisabledElement(element)) return;
        checked = !checked;
        element.setAttribute("aria-checked", String(checked));
        options.onChange?.(checked);
    };
    element.addEventListener("click", flip);
    element.addEventListener("keydown", (event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        flip();
    });
    render();
    if (read) scope.refreshers.push(render);
    watchDisabled(scope, element, options.disabled);
    return element;
}

export function buildSegmented<T>(scope: Scope, options: SegmentedOptions<T>): HTMLElement {
    if (options.menu) return buildPopup(scope, options);
    const element = el("div", `dw-seg${options.vertical ? " dw-seg--vertical" : ""}`);
    element.setAttribute("role", "radiogroup");
    if (options.label) element.setAttribute("aria-label", options.label);
    const read = typeof options.value === "function" ? (options.value as () => T) : null;
    let value = read ? read() : (options.value as T);

    const buttons = options.items.map((item) => {
        const button = el("button", "dw-seg__opt", item.label);
        button.type = "button";
        button.setAttribute("role", "radio");
        button.addEventListener("click", () => {
            if (button.disabled || item.value === value) return;
            value = item.value;
            render();
            options.onChange?.(item.value);
        });
        element.append(button);
        return button;
    });
    const render = () => {
        if (read) value = safely(read, value);
        buttons.forEach((button, index) => {
            const item = options.items[index];
            const disabled = safely(() => !!options.isDisabled?.(item.value), true);
            if (button.disabled !== disabled) button.disabled = disabled;
            const checked = String(item.value === value);
            if (button.getAttribute("aria-checked") !== checked) button.setAttribute("aria-checked", checked);
        });
    };
    render();
    // Availability can depend on other settings: re-evaluated every frame.
    scope.refreshers.push(render);
    return element;
}

function buildPopup<T>(scope: Scope, options: SegmentedOptions<T>): HTMLElement {
    const element = el("select", "dw-input dw-popup");
    if (options.label) element.setAttribute("aria-label", options.label);
    const read = typeof options.value === "function" ? (options.value as () => T) : null;
    let value = read ? read() : (options.value as T);
    options.items.forEach((item, index) => {
        const option = el("option", "", item.label);
        option.value = String(index);
        element.append(option);
    });
    element.addEventListener("change", () => {
        const item = options.items[element.selectedIndex];
        if (!item || item.value === value) return;
        value = item.value;
        options.onChange?.(item.value);
    });
    const render = () => {
        if (read) value = safely(read, value);
        let allDisabled = true;
        options.items.forEach((item, index) => {
            const disabled = safely(() => !!options.isDisabled?.(item.value), true);
            if (!disabled) allDisabled = false;
            const option = element.options[index];
            if (option.disabled !== disabled) option.disabled = disabled;
        });
        if (element.disabled !== allDisabled) element.disabled = allDisabled;
        const index = options.items.findIndex((item) => item.value === value);
        // Don't fight the user while the menu is open.
        if (element.selectedIndex !== index && document.activeElement !== element) element.selectedIndex = index;
    };
    render();
    scope.refreshers.push(render);
    return element;
}

export function buildSelect(options: SelectOptions): HTMLSelectElement {
    const element = el("select", "dw-input");
    for (const option of options.options) {
        const node = el("option", "", option.label);
        node.value = option.value;
        element.append(node);
    }
    element.value = options.value;
    element.addEventListener("change", () => options.onChange?.(element.value));
    return element;
}

/** The section element and its body. */
export function buildSection(options: SectionOptions): { element: HTMLElement; body: HTMLElement } {
    const element = el("section", "dw-section");
    if (options.title || options.aside?.length) {
        const head = el("div", "dw-section__head");
        head.append(el("h2", "dw-section__title", options.title ?? ""));
        if (options.aside?.length) {
            const aside = el("div", "dw-section__aside");
            aside.append(...options.aside);
            head.append(aside);
        }
        element.append(head);
    }
    const body = el("div", "dw-section__body");
    element.append(body);
    if (options.description) element.append(el("p", "dw-section__description", options.description));
    return { element, body };
}

/** The row element and its control slot on the right. */
export function buildRow(options: RowOptions): { element: HTMLElement; slot: HTMLElement } {
    const element = el("div", "dw-form-row");
    const texts = el("div", "dw-form-row__texts");
    texts.append(el("p", "dw-form-row__label", options.label));
    if (options.description) texts.append(el("p", "dw-form-row__description", options.description));
    const slot = el("div", "dw-form-row__control");
    element.append(texts, slot);
    return { element, slot };
}
