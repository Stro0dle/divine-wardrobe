/** DOM screens over BC's canvas; everything a screen creates lives in a scope released on unload (one per nav page). */
import { faCheck, faXmark } from "@fortawesome/free-solid-svg-icons";
import { icon } from "./icons";
import { logger } from "@/sdk/log";
import { CANVAS_HEIGHT, CANVAS_WIDTH, computeBox, sizeUnit, type Anchor } from "./layout";
import { ensureStyles } from "./styles";
import { uiTexts } from "./texts";
import { attachTooltip, el } from "./dom";
import { paintBackdrop } from "./backdrop";
import { buildButton, buildInput, buildRow, buildSection, buildSegmented, buildSelect, buildText, buildToggle } from "./controls";
import type { Box, ButtonOptions, InputOptions, NavHandle, NavItem, NavOptions, RowOptions, SectionOptions, SegmentedOptions, SelectOptions, TextOptions, ToggleOptions, Tooltip } from "./options";
import { Scope, type Placed } from "./scope";
import { currentScreen, openScreen, switchTo } from "./stack";
import { tileInk } from "./tint";

export { el } from "./dom";
export { closeScreens, currentScreen, openScreen } from "./stack";
export { TINT } from "./tint";
export type { Box, ButtonOptions, InputOptions, NavHandle, NavItem, NavOptions, RowOptions, SectionOptions, SegmentedOptions, SelectOptions, TextOptions, ToggleOptions, Tooltip } from "./options";

/** Size units (1 = 1% of the canvas' smaller side). */
const SHELL_FONT_SIZE = 2.2;

export abstract class Screen {
    public abstract get title(): string;
    protected get subtitle(): string {
        return "";
    }
    /** Data URL shown before the title. */
    protected get brandImage(): string | null {
        return null;
    }
    /** Extra classes on the shell, for a screen's own look. */
    protected get shellClass(): string {
        return "";
    }
    public returnTo: Screen | null = null;

    protected body!: HTMLElement;
    private shellElement!: HTMLElement;
    /** Moved into the side navigation when there is one. */
    private brandElement!: HTMLElement;
    private headerElement!: HTMLElement;
    private closeElement!: HTMLElement;

    private root = new Scope();
    /** The page's scope while that page loads. */
    private scope = this.root;
    private pageScope: Scope | null = null;
    private pageRun: (() => void) | null = null;

    protected onLoad?(): void;
    protected onRun?(): void;
    protected onClick?(): void;
    protected onUnload?(): void;
    /** Escape / close button, before leaving. */
    protected onExit?(): void;

    public load(): void {
        ensureStyles();
        this.root = new Scope();
        this.scope = this.root;
        this.pageScope = null;
        this.pageRun = null;
        this.buildShell();
        this.listen(window, "resize", () => this.relayout());
        if (typeof MainCanvas !== "undefined" && MainCanvas?.canvas) this.scaleShellText(MainCanvas.canvas.getBoundingClientRect());
        this.onLoad?.();
    }

    /** A shell that hides BC's whole canvas: nothing is painted under it. */
    protected get opaqueShell(): boolean {
        return false;
    }

    /** How much larger the shell's text is than designed, for this canvas size (CSS px). Small screens can ask for more. */
    protected shellTextScale(_canvas: DOMRect): number {
        return 1;
    }

    /** Called every frame. */
    public run(): void {
        if (!this.opaqueShell) paintBackdrop();
        for (const refresh of this.root.refreshers) refresh();
        if (this.pageScope) for (const refresh of this.pageScope.refreshers) refresh();
        this.onRun?.();
        this.pageRun?.();
    }

    public click(): void {
        this.onClick?.();
    }

    public unload(): void {
        try {
            this.onUnload?.();
        } finally {
            // Releasing the root also closes the open page (its disposer was registered there).
            this.root.dispose();
            this.scope = this.root;
            this.pageScope = null;
            this.pageRun = null;
        }
    }

    public exit(): void {
        this.onExit?.();
        if (currentScreen() === this) switchTo(this.returnTo);
    }

    protected open(screen: Screen): void {
        openScreen(screen);
    }

    public relayout(): void {
        if (typeof MainCanvas === "undefined" || !MainCanvas?.canvas) return;
        const canvas = MainCanvas.canvas.getBoundingClientRect();
        const viewport = { width: window.innerWidth, height: window.innerHeight };
        const scopes = this.pageScope ? [this.root, this.pageScope] : [this.root];
        for (const scope of scopes) {
            for (const { element, placement, positioned } of scope.placed) {
                Object.assign(element.style, computeBox(placement, canvas, viewport, positioned));
            }
        }
        this.scaleShellText(canvas);
    }

    private scaleShellText(canvas: DOMRect): void {
        if (!this.shellElement || canvas.width === 0) return;
        const scale = this.shellTextScale(canvas);
        this.shellElement.style.fontSize = `${Math.round(SHELL_FONT_SIZE * sizeUnit(canvas) * scale * 100) / 100}px`;
        this.shellElement.classList.toggle("dw-shell--compact", scale !== 1);
    }

    private buildShell(): void {
        const shell = this.mount(el("div", `dw-shell ${this.shellClass}`.trim()), { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT, fontSize: SHELL_FONT_SIZE });
        const header = el("header", "dw-shell__header");
        const brand = el("div", "dw-brand");
        const texts = el("div", "dw-brand__texts");
        const title = el("h1", "dw-brand__title", this.title);
        title.title = this.title;
        texts.append(title);
        if (this.subtitle) texts.append(el("p", "dw-brand__subtitle", this.subtitle));
        const image = this.brandImage;
        if (image) {
            const mark = el("img", "dw-brand__mark");
            mark.src = image;
            mark.alt = "";
            brand.append(mark);
        }
        brand.append(texts);
        this.shellElement = shell;
        this.brandElement = brand;

        const close = el("button", "dw-iconbtn");
        close.type = "button";
        close.append(icon(faXmark));
        Screen.tooltip(close, { text: uiTexts.back(), side: "left" });
        close.addEventListener("click", () => this.exit());
        header.append(brand, close);
        this.headerElement = header;
        this.closeElement = close;

        this.body = el("div", "dw-shell__body");
        shell.append(header, this.body);
    }

    /** Removed with the current scope. */
    protected listen<K extends keyof WindowEventMap>(target: Window, type: K, listener: (event: WindowEventMap[K]) => void): void;
    protected listen(target: EventTarget, type: string, listener: (event: Event) => void): void;
    protected listen(target: EventTarget, type: string, listener: (event: any) => void): void {
        target.addEventListener(type, listener);
        this.scope.disposers.push(() => target.removeEventListener(type, listener));
    }

    protected onDispose(dispose: () => void): void {
        this.scope.disposers.push(dispose);
    }

    /** Every frame while the current scope lives. */
    protected onRefresh(refresh: () => void): void {
        this.scope.refreshers.push(refresh);
    }

    /** Records `element` in the current scope; flow child or pinned on the canvas. */
    protected mount<E extends HTMLElement>(element: E, box: Box): E {
        element.classList.add("dw-el");
        if (box.className) element.classList.add(...box.className.split(" ").filter(Boolean));
        if (box.style) Object.assign(element.style, box.style);
        (box.parent ?? document.body).append(element);
        const placed: Placed = { element, placement: box, positioned: !box.parent };
        this.scope.placed.push(placed);
        this.scope.elements.push(element);
        if (typeof MainCanvas !== "undefined" && MainCanvas?.canvas) {
            const canvas = MainCanvas.canvas.getBoundingClientRect();
            Object.assign(element.style, computeBox(box, canvas, { width: window.innerWidth, height: window.innerHeight }, placed.positioned));
        }
        return element;
    }

    protected static tooltip(host: HTMLElement, tooltip: Tooltip | undefined): void {
        attachTooltip(host, tooltip);
    }

    protected button(options: ButtonOptions): HTMLElement {
        return this.mount(buildButton(this.scope, options), options);
    }

    protected text(options: TextOptions): HTMLElement {
        return this.mount(buildText(options), options);
    }

    protected input(options: InputOptions): HTMLInputElement | HTMLTextAreaElement {
        return this.mount(buildInput(this.scope, options), options);
    }

    protected toggle(options: ToggleOptions): HTMLElement {
        return this.mount(buildToggle(this.scope, options), options);
    }

    protected segmented<T>(options: SegmentedOptions<T>): HTMLElement {
        return this.mount(buildSegmented(this.scope, options), options);
    }

    protected select(options: SelectOptions): HTMLSelectElement {
        return this.mount(buildSelect(options), options);
    }

    protected container(options: Box = {}): HTMLDivElement {
        return this.mount(el("div"), options);
    }

    /** Returns the group's body. */
    protected section(options: SectionOptions): HTMLElement {
        const { element, body } = buildSection(options);
        this.mount(element, options);
        return body;
    }

    /** Returns the control slot on the right. */
    protected row(options: RowOptions): HTMLElement {
        const { element, slot } = buildRow(options);
        this.mount(element, options);
        return slot;
    }

    protected pageHead(parent: HTMLElement, title: string, text?: string): void {
        const head = this.mount(el("div", "dw-page-head"), { parent });
        head.append(el("h2", "dw-page-head__title", title));
        if (text) head.append(el("p", "dw-page-head__text", text));
    }

    /** Each page has its own scope, released when leaving it. */
    protected nav(options: NavOptions): NavHandle {
        let navElement: HTMLElement;
        if (options.tabs) {
            this.shellElement.classList.add("dw-shell--tabs");
            navElement = this.mount(el("nav", "dw-nav dw-nav--tabs"), { parent: this.headerElement });
            this.headerElement.insertBefore(navElement, this.closeElement);
        } else {
            this.shellElement.classList.add("dw-shell--nav");
            this.body.classList.add("dw-shell__body--nav");
            const sidebar = this.mount(el("aside", "dw-sidebar"), { parent: this.body });
            sidebar.append(this.brandElement);
            navElement = this.mount(el("nav", "dw-nav"), { parent: sidebar });
        }
        navElement.setAttribute("aria-label", this.title);
        const column = this.mount(el("div", "dw-column"), { parent: this.body });
        const page = this.mount(el("div", "dw-main"), { parent: column });
        const owner = this.scope;
        let active: { item: NavItem; scope: Scope } | null = null;

        const close = () => {
            if (!active) return;
            const { item, scope } = active;
            active = null;
            this.pageRun = null;
            this.pageScope = null;
            try {
                item.unload?.();
            } finally {
                scope.dispose();
                page.replaceChildren();
            }
        };
        const buttons = options.items.map((item, index) => {
            const button = el("button", "dw-nav__item");
            button.type = "button";
            if (item.icon) {
                const tile = el("span", "dw-nav__tile");
                if (item.tint) {
                    tile.style.setProperty("--dw-tile", item.tint);
                    tile.style.setProperty("--dw-tile-ink", tileInk(item.tint));
                }
                tile.append(item.icon);
                button.append(tile);
            }
            button.append(el("span", "", item.label));
            button.addEventListener("click", () => select(index));
            navElement.append(button);
            return button;
        });
        if (!options.tabs) {
            navElement.append(el("div", "dw-nav__spacer"));
            if (options.note) navElement.append(el("p", "dw-nav__note", options.note));
        }

        const select = (index: number) => {
            const item = options.items[index];
            if (!item || active?.item === item) return;
            close();
            buttons.forEach((button, i) => {
                if (i === index) button.setAttribute("aria-current", "page");
                else button.removeAttribute("aria-current");
            });
            const scope = new Scope();
            active = { item, scope };
            this.pageScope = scope;
            page.scrollTop = 0;
            // Only what the page creates while loading belongs to it.
            const previous = this.scope;
            this.scope = scope;
            try {
                item.load(page);
            } catch (error) {
                logger.error(`Failed to load page ${item.label}:`, error);
            } finally {
                this.scope = previous;
            }
            this.pageRun = item.run ?? null;
            options.onSelect?.(index);
        };

        owner.disposers.push(close);
        select(Math.min(Math.max(0, options.initial ?? 0), options.items.length - 1));
        return { column, select };
    }
}

export function checkIcon(): SVGElement {
    return icon(faCheck);
}

export type { Anchor };
