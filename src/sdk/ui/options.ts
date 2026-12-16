import type { Placement } from "./layout";

export interface Box extends Placement {
    /** Flow inside this element instead of pinning on the canvas. */
    parent?: HTMLElement
    style?: Partial<CSSStyleDeclaration>
    className?: string
}

export interface Tooltip {
    text: string
    side?: "left" | "right" | "top" | "bottom"
}

export interface ButtonOptions extends Box {
    text?: string
    icon?: string | SVGElement
    variant?: "primary" | "secondary" | "ghost" | "danger"
    tooltip?: Tooltip
    /** Opens this URL in a new tab instead of calling `onClick`. */
    href?: string
    onClick?: () => void
    disabled?: () => boolean
}

export interface TextOptions extends Box {
    text: string
    tone?: "muted" | "small" | "callout" | "warning" | "danger" | "success"
    tag?: "p" | "span" | "div"
    align?: "left" | "center" | "right"
}

export interface InputOptions extends Box {
    value?: string
    placeholder?: string
    multiline?: boolean
    type?: string
    maxLength?: number
    inputMode?: HTMLInputElement["inputMode"]
    /** On commit (blur / Enter). */
    onChange?: (value: string) => void
    /** On every keystroke. */
    onInput?: (value: string) => void
    disabled?: () => boolean
}

export interface ToggleOptions extends Box {
    label: string
    description?: string
    checked: boolean | (() => boolean)
    onChange?: (checked: boolean) => void
    disabled?: () => boolean
}

export interface SegmentedOptions<T> extends Box {
    items: readonly { label: string; value: T }[]
    /** A function is re-read every frame. */
    value: T | (() => T)
    onChange?: (value: T) => void
    /** Re-evaluated every frame. */
    isDisabled?: (value: T) => boolean
    vertical?: boolean
    /** Pop-up menu instead of a button row. */
    menu?: boolean
    label?: string
}

export interface SelectOptions extends Box {
    options: { value: string; label: string }[]
    value: string
    onChange?: (value: string) => void
}

export interface SectionOptions extends Box {
    title?: string
    description?: string
    /** Nodes right of the heading. */
    aside?: Node[]
}

export interface RowOptions extends Box {
    label: string
    description?: string
}

export interface NavItem {
    label: string
    icon?: SVGElement
    /** Icon tile colour; the accent by default. */
    tint?: string
    load: (page: HTMLElement) => void
    run?: () => void
    unload?: () => void
}

export interface NavOptions {
    items: NavItem[]
    initial?: number
    /** Called after a page loaded. */
    onSelect?: (index: number) => void
    note?: string
    /** Tabs in the header instead of a sidebar. */
    tabs?: boolean
}

export interface NavHandle {
    column: HTMLElement
    select(index: number): void
}
