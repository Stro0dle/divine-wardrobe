import { faArrowLeft, faBroom, faCircleQuestion, faCopy, faEraser, faFileImport, faFloppyDisk, faKey, faLayerGroup, faLock, faLockOpen, faPalette, faPlus, faSliders, faUserPen, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { t } from "@/i18n";
import { paintBackdrop } from "@/sdk/ui/backdrop";
import { icon } from "@/sdk/ui/icons";
import { computeBox, type Placement } from "@/sdk/ui/layout";
import { el } from "@/sdk/ui/screen";
import { ensureStyles } from "@/sdk/ui/styles";
import { session } from "@/outfits/session";
import { clearRestraints, copyCode, importIntoStudio, newOutfit, openAppearance, openColors, openLayering, saveFromStudio, showHelp } from "./actions";
import { clickExtended, drawExtended, editLock, lockHasSettings, openProperties } from "./extended";
import { fillItems, fillLocks, removeItem, removeLock } from "./grid";
import { COLOR_BOX, equipped, inStudioMode, onStudioChange, STAGE, studio } from "./state";

interface Pinned { element: HTMLElement; placement: Placement }

/** Same size unit as the wardrobe screen. */
const FONT = 2.2;
const ZONE_COLORS = { empty: "#80808060", worn: "#6a6bb0cc", selected: "#d94c8e" } as const;
const LOCK_MARGIN = 5;

let pinned: Pinned[] = [];
let chrome: { root: HTMLElement; grid: HTMLElement; tools: HTMLElement; subtitle: HTMLElement; zone: HTMLElement } | null = null;

function canvasRect(): DOMRect | null {
    return typeof MainCanvas !== "undefined" && MainCanvas?.canvas ? MainCanvas.canvas.getBoundingClientRect() : null;
}

export function relayoutStudio(): void {
    const canvas = canvasRect();
    if (!canvas) return;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    for (const { element, placement } of pinned) Object.assign(element.style, computeBox(placement, canvas, viewport, true));
}

function pin<E extends HTMLElement>(root: HTMLElement, element: E, placement: Placement): E {
    element.classList.add("dw-el");
    root.append(element);
    pinned.push({ element, placement });
    return element;
}

function toolButton(glyph: IconDefinition, label: string, onClick: () => void, className = ""): HTMLButtonElement {
    const button = el("button", `dw-iconbtn dw-studio__tool ${className}`.trim());
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(icon(glyph));
    button.addEventListener("click", onClick);
    return button;
}

function actionButton(glyph: IconDefinition, label: string, onClick: () => void, variant = "secondary"): HTMLButtonElement {
    const button = el("button", `dw-button dw-button--${variant} dw-button--wide`);
    button.type = "button";
    button.append(icon(glyph), el("span", "dw-button__label", label));
    button.addEventListener("click", onClick);
    return button;
}

function buildToolbar(root: HTMLElement, leave: () => void): { tools: HTMLElement; subtitle: HTMLElement; zone: HTMLElement } {
    const bar = pin(root, el("div", "dw-studio__bar"), { x: 790, y: 20, width: 1190, height: 90, fontSize: FONT });
    const texts = el("div", "dw-studio__texts");
    const subtitle = el("p", "dw-studio__subtitle");
    const zone = el("p", "dw-studio__zone");
    texts.append(el("h1", "dw-studio__title", t("studio.title")), subtitle, zone);
    const tools = el("div", "dw-studio__tools");
    bar.append(texts, tools, toolButton(faArrowLeft, t("common.back"), leave, "dw-studio__back"));
    return { tools, subtitle, zone };
}

function buildActions(root: HTMLElement): void {
    const column = pin(root, el("div", "dw-studio__actions"), { x: 1705, y: 125, width: 275, height: 855, fontSize: FONT });
    column.append(
        actionButton(faFloppyDisk, t("studio.save"), () => void saveFromStudio(), "primary"),
        actionButton(faUserPen, t("studio.appearance"), openAppearance),
        actionButton(faCopy, t("studio.copy_code"), copyCode),
        actionButton(faFileImport, t("studio.import_code"), () => void importIntoStudio()),
        actionButton(faBroom, t("studio.clear"), () => void clearRestraints()),
        actionButton(faPlus, t("studio.new"), () => void newOutfit()),
        el("span", "dw-studio__spacer"),
        actionButton(faCircleQuestion, t("studio.help"), showHelp, "ghost")
    );
}

function buildGrid(root: HTMLElement): HTMLElement {
    const host = pin(root, el("div", "dialog-root dw-studio__grid"), { x: 790, y: 125, width: 900, height: 855 });
    host.id = "dw-studio-grid";
    const grid = el("div", "dialog-grid scroll-box");
    host.append(grid);
    return grid;
}

function itemTools(item: Item): HTMLElement[] {
    const tools = [toolButton(faEraser, t("studio.remove_item"), removeItem)];
    const locked = InventoryItemHasEffect(item, "Lock", true);
    if (locked) tools.push(toolButton(faLockOpen, t("studio.remove_lock"), removeLock));
    if (locked && lockHasSettings(item)) tools.push(toolButton(faKey, t("studio.lock_settings"), editLock));
    if (!locked && InventoryDoesItemAllowLock(item)) tools.push(toolButton(faLock, t("studio.add_lock"), () => showLocks()));
    if (item.Asset.Archetype) tools.push(toolButton(faSliders, t("studio.properties"), openProperties));
    tools.push(toolButton(faPalette, t("studio.colors"), openColors), toolButton(faLayerGroup, t("studio.layering"), openLayering));
    return tools;
}

function showLocks(): void {
    studio.mode = "locks";
    renderStudio();
}

export function renderStudio(): void {
    if (!chrome) return;
    const editing = session.studio.editing;
    chrome.subtitle.textContent = editing ? t("studio.editing", { name: editing }) : t("studio.new_outfit");
    chrome.zone.textContent = studio.group ? t("studio.zone", { zone: studio.group.Description || studio.group.Name }) : t("studio.pick_zone");
    const item = equipped();
    chrome.tools.replaceChildren(...(item ? itemTools(item) : []));
    if (studio.mode === "locks") fillLocks(chrome.grid);
    else fillItems(chrome.grid);
}

export function buildStudio(leave: () => void): void {
    ensureStyles();
    removeStudio();
    const root = el("div", "dw-studio");
    document.body.append(root);
    const { tools, subtitle, zone } = buildToolbar(root, leave);
    buildActions(root);
    const grid = buildGrid(root);
    chrome = { root, grid, tools, subtitle, zone };
    onStudioChange(renderStudio);
    relayoutStudio();
    renderStudio();
}

export function removeStudio(): void {
    chrome?.root.remove();
    chrome = null;
    pinned = [];
}

function fillRounded(color: string, x: number, y: number, width: number, height: number, radius: number): void {
    MainCanvas.fillStyle = color;
    MainCanvas.beginPath();
    MainCanvas.roundRect(x, y, width, height, radius);
    MainCanvas.fill();
}

/** The mannequin stands in a photo frame, as light as the wardrobe's, so dark outfits stand out. */
function paintStage(): void {
    paintBackdrop();
    MainCanvas.save();
    fillRounded("#b05c84", 225, 28, 550, 964, 30);
    fillRounded("#ffffff", 225, 12, 550, 970, 30);
    fillRounded("#d5daf3", 239, 26, 522, 942, 20);
    MainCanvas.restore();
}

function drawZones(dummy: Character): void {
    studio.drawingZones = true;
    try {
        for (const group of AssetGroup) {
            if (!group.IsItem() || !group.Zone) continue;
            const item = InventoryGet(dummy, group.Name);
            const color = studio.group?.Name === group.Name ? ZONE_COLORS.selected : item ? ZONE_COLORS.worn : ZONE_COLORS.empty;
            DrawAssetGroupZone(dummy, group.Zone, STAGE.zoom, STAGE.x, STAGE.y, dummy.HeightRatio || 1, color, 3);
            const lock = item?.Property?.LockedBy;
            if (lock) drawLockIcon(dummy, group.Zone[0], lock);
        }
    } finally {
        studio.drawingZones = false;
    }
}

/** Top left corner of the zone, clear of its frame. Placed by BC's own zone maths, like the frames: a character's height also shifts her zones. */
function drawLockIcon(dummy: Character, zone: RectTuple, lock: string): void {
    const [x, y, width, height] = DialogGetCharacterZone(dummy, zone, STAGE.x, STAGE.y, STAGE.zoom, dummy.HeightRatio || 1);
    const size = Math.min(50, width * 0.3, height * 0.3);
    DrawImageResize(`Assets/${dummy.AssetFamily}/ItemMisc/Preview/${lock}.png`, x + LOCK_MARGIN, y + LOCK_MARGIN, size, size);
}

/** MustDraw is left alone: BC sets it when an image finishes loading, and DrawCharacter then redraws the mannequin with it. */
function drawMannequin(dummy: Character): void {
    if (studio.refreshFrames > 0) {
        CharacterRefresh(dummy, false);
        studio.refreshFrames--;
    }
    CharacterAppearanceSetHeightModifiers(dummy);
    DrawCharacter(dummy, STAGE.x, STAGE.y, STAGE.zoom, true);
    drawZones(dummy);
}

export function runStudio(): void {
    const dummy = studio.dummy;
    if (!dummy) return;
    if (chrome) chrome.root.hidden = !inStudioMode("items", "locks");
    if (studio.mode === "extended") return drawExtended();
    if (studio.mode !== "color") paintStage();
    drawMannequin(dummy);
    if (studio.mode === "color" && studio.group) ItemColorDraw(dummy, studio.group.Name, ...COLOR_BOX);
    if (studio.mode === "layering" && Layering.IsActive()) Layering.Resize(false);
}

function clickZone(dummy: Character): void {
    const ratio = dummy.HeightRatio || 1;
    const group = AssetGroup.find((candidate) => candidate.IsItem() && candidate.Zone?.some((zone) => DialogClickedInZone(dummy, zone, STAGE.zoom, STAGE.x, STAGE.y, ratio)));
    if (!group || group.Name === studio.group?.Name) return;
    studio.group = group;
    studio.mode = "items";
    renderStudio();
}

export function clickStudio(): void {
    const dummy = studio.dummy;
    if (!dummy) return;
    if (studio.mode === "extended") return clickExtended();
    if (studio.mode === "color" && studio.group) return ItemColorClick(dummy, studio.group.Name, ...COLOR_BOX);
    if (inStudioMode("items", "locks") && MouseIn(0, 0, 750, 1000)) clickZone(dummy);
}
