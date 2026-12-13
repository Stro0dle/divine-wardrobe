/** Plain form controls for modals, styled like the screens' rows. */
import { el } from "@/sdk/ui/screen";

export function field(label: string, ...controls: Node[]): HTMLElement {
    const wrapper = el("div", "dw-field");
    const row = el("div", "dw-field__controls");
    row.append(...controls);
    wrapper.append(el("p", "dw-field-label", label), row);
    return wrapper;
}

export function switchControl(label: string, checked: boolean, onChange: (checked: boolean) => void): HTMLElement {
    const element = el("div", "dw-switch");
    element.setAttribute("role", "switch");
    element.tabIndex = 0;
    const texts = el("div", "dw-switch__texts");
    texts.append(el("p", "dw-switch__label", label));
    element.append(texts, el("span", "dw-switch__track"));
    let value = checked;
    const render = () => element.setAttribute("aria-checked", String(value));
    const flip = () => {
        value = !value;
        render();
        onChange(value);
    };
    element.addEventListener("click", flip);
    element.addEventListener("keydown", (event) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        flip();
    });
    render();
    return element;
}

export function selectControl<T extends string | number>(options: readonly { label: string; value: T }[], value: T, onChange: (value: T) => void): HTMLSelectElement {
    const select = el("select", "dw-input dw-popup");
    options.forEach((option, index) => {
        const node = el("option", "", option.label);
        node.value = String(index);
        node.selected = option.value === value;
        select.append(node);
    });
    select.addEventListener("change", () => onChange(options[select.selectedIndex].value));
    return select;
}

export function segmentedControl<T>(items: readonly { label: string; value: T }[], value: T, onChange: (value: T) => void): HTMLElement {
    const element = el("div", "dw-seg");
    element.setAttribute("role", "radiogroup");
    let current = value;
    const buttons = items.map((item) => {
        const button = el("button", "dw-seg__opt", item.label);
        button.type = "button";
        button.setAttribute("role", "radio");
        button.addEventListener("click", () => {
            current = item.value;
            render();
            onChange(item.value);
        });
        return button;
    });
    const render = () => buttons.forEach((button, index) => button.setAttribute("aria-checked", String(items[index].value === current)));
    element.append(...buttons);
    render();
    return element;
}

export function textInput(value: string, options: { maxLength?: number; placeholder?: string; multiline?: boolean; onInput?: (value: string) => void } = {}): HTMLInputElement | HTMLTextAreaElement {
    const input = options.multiline ? el("textarea", "dw-input") : el("input", "dw-input");
    if (input instanceof HTMLTextAreaElement) input.rows = 2;
    input.value = value;
    input.spellcheck = false;
    if (options.maxLength) input.maxLength = options.maxLength;
    if (options.placeholder) input.placeholder = options.placeholder;
    if (options.onInput) input.addEventListener("input", () => options.onInput!(input.value));
    return input;
}

export function smallButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = el("button", "dw-button", text);
    button.type = "button";
    button.addEventListener("click", (event) => {
        event.preventDefault();
        onClick();
    });
    return button;
}
