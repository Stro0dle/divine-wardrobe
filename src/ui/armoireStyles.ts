/**
 * The wardrobe's look: a wooden armoire with brass and parchment. Scoped to `.dw-armoire`, so the Studio,
 * dialogs and toasts keep the shared theme. Sizes come from a 2000 × 1000 board where 1em = 22 canvas px:
 * each length is board px / 22, or / the element's own font size once it sets one.
 */

const STYLE_ID = "dw-armoire-styles";

const CSS = `
.dw-armoire {
    --ink: #1d140c; --ink-2: #3f2716; --ink-3: #5c4a35;
    --paper: #f4ead3; --paper-2: #e9dcbf; --paper-line: #d9c49a; --paper-hi: #fff6dc; --field: #fffaf0;
    --brass: #c9a24a; --brass-hi: #e6c878; --brass-lo: #8c6b24; --brass-edge: #b38a35;
    --wood: #5b3a22; --wood-2: #4a2e1b; --wood-3: #432a18; --wood-dark: #2c1a0e; --wood-edge: #3f2716;
    --velvet: #2a1a1e; --velvet-2: #3d2529; --velvet-line: #6b4a3a;
    --cream: #f1e6cf; --cream-2: #dccaa6; --cream-3: #cbb58c;
    --rose: #f08a7a; --danger: #a3291c; --danger-bg: #f3d6cf;
    padding: 0.91em; background: #1f1611; color: var(--ink); line-height: 1.35;
}
.dw-armoire::before {
    content: ""; position: absolute; inset: 0.91em; z-index: 0; pointer-events: none; opacity: 1;
    background: var(--wood); border-radius: 1em 1em 0.45em 0.45em;
    box-shadow: 0 0 0 0.09em var(--wood-dark), inset 0 0 0 0.27em var(--wood-2), 0 1.36em 2.73em rgba(0, 0, 0, 0.55);
}
.dw-armoire::after { display: none; }
.dw-armoire > * { position: relative; z-index: 1; }
.dw-armoire :focus-visible { outline: 0.14em solid var(--brass-hi); outline-offset: 0.1em; }
.dw-armoire .dw-paper :focus-visible { outline-color: #7a5a1c; }
.dw-armoire button { font: inherit; }
.dw-armoire svg { flex-shrink: 0; }
.dw-armoire ::-webkit-scrollbar-thumb { background: rgba(201, 162, 74, 0.45); }

/* Header: brand, tabs, close. */
.dw-armoire .dw-shell__header {
    height: 4.36em; flex-shrink: 0; justify-content: flex-start; gap: 1.27em; padding: 0 1.36em; margin: 0 0 1em;
    background: var(--wood-3); border-bottom: 0.14em solid var(--wood-dark); border-radius: 1em 1em 0 0;
}
.dw-armoire .dw-brand { width: 16.36em; flex-shrink: 0; }
.dw-armoire .dw-brand__title { font-size: 1.55em; font-weight: 700; line-height: 1; color: var(--brass-hi); }
.dw-armoire .dw-brand__subtitle { margin-top: 0.29em; font-size: 0.64em; color: var(--cream-2); }
.dw-armoire .dw-nav--tabs { flex: 1; min-width: 0; flex-direction: row; align-items: center; gap: 0.55em; overflow: visible; }
.dw-armoire .dw-nav--tabs .dw-nav__item {
    width: auto; height: 3em; gap: 0.63em; padding: 0 1.13em; border-radius: 0.5em 0.5em 0 0;
    font-size: 0.73em; font-weight: 500; letter-spacing: 0.01em; color: var(--cream-2); white-space: nowrap;
}
.dw-armoire .dw-nav--tabs .dw-nav__item:hover { background: rgba(230, 200, 120, 0.08); color: var(--brass-hi); }
.dw-armoire .dw-nav--tabs .dw-nav__item[aria-current="page"] {
    background: rgba(230, 200, 120, 0.12); color: var(--brass-hi); font-weight: 600; box-shadow: inset 0 -0.19em 0 var(--brass);
}
.dw-armoire .dw-nav--tabs .dw-nav__tile { width: auto; height: auto; background: none; color: inherit; }
.dw-armoire .dw-nav--tabs .dw-nav__tile svg { width: 1.13em; height: 1.13em; }
.dw-armoire .dw-shell__header > .dw-iconbtn {
    width: 2.18em; height: 2.18em; margin-left: auto; background: var(--wood-dark); color: var(--brass-hi);
    box-shadow: inset 0 0 0 0.09em var(--brass-lo);
}
.dw-armoire .dw-shell__header > .dw-iconbtn:hover { background: #3a2313; color: #fff1c9; }
.dw-armoire .dw-shell__header > .dw-iconbtn svg { width: 0.91em; height: 0.91em; }
.dw-armoire .dw-shell__body { margin: 0; padding: 0 1.09em 1.09em; }
.dw-armoire .dw-column { flex: 1; min-height: 0; padding: 0; gap: 0; }
.dw-armoire .dw-main { padding: 0; gap: 0; overflow: hidden; }

/* Shared pieces. */
.dw-armoire .dw-paper { background: var(--paper); color: var(--ink); }
.dw-armoire .dw-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.53em; height: 2.93em; padding: 0 1.2em;
    border: none; border-radius: 0.53em; background: none; color: var(--ink-2); font-size: 0.68em; font-weight: 600;
    cursor: pointer; white-space: nowrap; transition: background 120ms ease, transform 120ms ease, filter 120ms ease;
}
.dw-armoire .dw-btn svg { width: 1.2em; height: 1.2em; }
.dw-armoire .dw-btn:active:not(:disabled) { transform: scale(0.97); }
.dw-armoire .dw-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.dw-armoire .dw-btn--gold { background: var(--brass); color: var(--ink); box-shadow: 0 0.2em 0 var(--brass-lo); }
.dw-armoire .dw-btn--gold:hover:not(:disabled) { background: #d4ae56; }
.dw-armoire .dw-btn--line { box-shadow: inset 0 0 0 0.11em var(--brass-edge); }
.dw-armoire .dw-btn--line:hover:not(:disabled) { background: rgba(179, 138, 53, 0.14); }
.dw-armoire .dw-btn--danger { color: var(--danger); box-shadow: inset 0 0 0 0.11em var(--danger); }
.dw-armoire .dw-btn--danger:hover:not(:disabled) { background: rgba(163, 41, 28, 0.1); }
.dw-armoire .dw-btn--dark { background: var(--wood-dark); color: var(--brass-hi); box-shadow: inset 0 0 0 0.1em var(--brass-lo); }
.dw-armoire .dw-btn--dark:hover:not(:disabled) { background: #3a2313; }
.dw-armoire .dw-square {
    width: 2em; height: 2em; flex-shrink: 0; display: flex; align-items: center; justify-content: center; padding: 0;
    border: none; border-radius: 0.36em; background: var(--velvet-2); color: var(--cream); cursor: pointer;
    box-shadow: inset 0 0 0 0.07em var(--velvet-line); transition: background 120ms ease;
}
.dw-armoire .dw-square:hover:not(:disabled) { background: #4c2f33; }
.dw-armoire .dw-square svg { width: 0.82em; height: 0.82em; }
.dw-armoire .dw-square--plain { background: none; box-shadow: none; color: var(--cream-2); }
.dw-armoire .dw-square--plain:hover:not(:disabled) { background: rgba(230, 200, 120, 0.1); }
.dw-armoire .dw-square--rose { color: var(--rose); }
.dw-armoire .dw-square--dark { background: var(--wood-dark); color: var(--cream); box-shadow: inset 0 0 0 0.07em var(--velvet-line); }
.dw-armoire .dw-square--pinned { background: var(--brass); color: var(--ink); box-shadow: inset 0 0 0 0.07em var(--brass-lo); }
.dw-armoire .dw-search {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.36em; height: 2em; padding: 0 0.64em;
    border-radius: 1em; background: var(--paper); color: var(--ink-3);
}
.dw-armoire .dw-search svg { width: 0.77em; height: 0.77em; }
.dw-armoire .dw-search input {
    flex: 1; min-width: 0; height: 100%; border: none; background: none; outline: none; padding: 0;
    font: inherit; font-size: 0.68em; color: var(--ink);
}
.dw-armoire .dw-search input::placeholder { color: var(--ink-3); }
.dw-armoire .dw-search:focus-within { box-shadow: 0 0 0 0.14em var(--brass-hi); }
.dw-armoire select.dw-pick {
    height: 2.57em; padding: 0 2em 0 0.7em; border-radius: 0.43em; border: 0.11em solid var(--brass-edge);
    background: var(--field) no-repeat right 0.6em center / 0.55em auto; color: var(--ink); font: inherit; font-size: 0.64em;
    appearance: none; -webkit-appearance: none; cursor: pointer; color-scheme: light;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14'%3E%3Cpath d='M2 5l3-3 3 3M2 9l3 3 3-3' fill='none' stroke='%237a5a1c' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
}
.dw-armoire select.dw-pick:disabled { opacity: 0.55; cursor: not-allowed; }
.dw-armoire .dw-kicker { margin: 0; font-size: 0.55em; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
.dw-armoire .dw-display { font-family: var(--dw-display-font); }

/* Tenues: rack, chosen outfit, mirror. */
.dw-armoire .dw-wardrobe { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 18.18em 27.27em; gap: 0.91em; }
.dw-armoire .dw-rack {
    min-height: 0; display: flex; flex-direction: column; gap: 0.64em; padding: 0.91em; border-radius: 0.45em;
    background: var(--velvet); box-shadow: inset 0 0 0 0.14em var(--wood-edge), inset 0 0.64em 1.55em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-rack__tools { display: flex; align-items: center; gap: 0.45em; position: relative; z-index: 3; }
.dw-armoire .dw-rack__head { display: flex; align-items: baseline; gap: 0.55em; padding: 0 0.18em; min-width: 0; }
.dw-armoire .dw-rack__title {
    flex: 1; min-width: 0; margin: 0; font-family: var(--dw-display-font); font-size: 1.18em; font-weight: 600; color: var(--cream);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dw-armoire .dw-rack__count { font-size: 0.59em; color: var(--cream-3); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dw-armoire .dw-rack__rod {
    height: 0.55em; margin: 0 -0.36em; border-radius: 0.27em; flex-shrink: 0;
    background: linear-gradient(#f0d78f, var(--brass) 45%, #7a5a1c); box-shadow: 0 0.18em 0.36em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-rack__grid {
    flex: 1; min-height: 0; overflow-y: auto; margin-top: -0.55em; padding: 0 0.2em 0.4em;
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.82em 0.73em; align-content: start;
}
.dw-armoire .dw-rack__empty { grid-column: 1 / -1; margin: 2em 0 0; text-align: center; font-size: 0.73em; color: var(--cream-2); }
.dw-armoire .dw-hanger { position: relative; min-width: 0; }
/* Hangers out of view skip layout and paint: a folder of hundreds stays quick to redraw. Only where their rings and shadows can still overflow. */
@supports (overflow-clip-margin: 1em) {
    .dw-armoire .dw-hanger { content-visibility: auto; contain-intrinsic-size: auto 5.6em; overflow-clip-margin: 1em; }
}
.dw-armoire .dw-hanger__card {
    width: 100%; display: flex; flex-direction: column; align-items: center; padding: 0; border: none; background: none;
    cursor: pointer; text-align: left; color: inherit;
}
.dw-armoire .dw-hanger__hook { width: 4.18em; height: 1.82em; fill: none; stroke: var(--brass); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.dw-armoire .dw-hanger__paper {
    width: 100%; min-height: 3.73em; margin-top: -0.18em; display: flex; flex-direction: column; justify-content: center; gap: 0.18em;
    padding: 0.55em 0.64em 0.45em 2.18em; border-radius: 0.36em; background: var(--paper);
    box-shadow: 0 0.27em 0.64em rgba(0, 0, 0, 0.4); transition: background 120ms ease, box-shadow 160ms ease, transform 160ms ease;
}
.dw-armoire .dw-hanger__card:hover .dw-hanger__paper { background: #fbf2dc; transform: translateY(-0.05em); }
.dw-armoire .dw-hanger--on .dw-hanger__paper { background: var(--paper-hi); box-shadow: 0 0 0 0.14em var(--brass-hi), 0 0.45em 1em rgba(0, 0, 0, 0.55); }
.dw-armoire .dw-hanger--ticked .dw-hanger__paper { box-shadow: 0 0 0 0.11em var(--brass), 0 0.27em 0.64em rgba(0, 0, 0, 0.4); }
.dw-armoire .dw-hanger__name {
    font-size: 0.68em; font-weight: 600; line-height: 1.25; color: var(--ink); overflow-wrap: anywhere;
    overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.dw-armoire .dw-hanger__meta { min-height: 1.3em; font-size: 0.55em; color: var(--ink-3); }
.dw-armoire .dw-hanger__tick {
    position: absolute; top: 2.95em; left: 0.55em; width: 1.09em; height: 1.09em; padding: 0; border-radius: 0.27em;
    border: 0.09em solid var(--brass-edge); background: var(--field); color: var(--ink);
    display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.dw-armoire .dw-hanger__tick svg { width: 0.64em; height: 0.64em; stroke-width: 3; opacity: 0; transform: scale(0.6); transition: opacity 120ms ease, transform 160ms ease; }
.dw-armoire .dw-hanger__tick:hover { border-color: #7a5a1c; }
.dw-armoire .dw-hanger--ticked .dw-hanger__tick { background: var(--brass); }
.dw-armoire .dw-hanger--ticked .dw-hanger__tick svg { opacity: 1; transform: none; }
.dw-armoire .dw-hanger__moves { position: absolute; top: 1.95em; right: 0.3em; display: flex; gap: 0.15em; }
.dw-armoire .dw-hanger__moves button {
    width: 1.27em; height: 1.27em; padding: 0; border: none; border-radius: 50%; background: var(--paper-2); color: var(--ink-2);
    display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.dw-armoire .dw-hanger__moves button:hover:not(:disabled) { background: var(--brass); }
.dw-armoire .dw-hanger__moves button:disabled { opacity: 0.35; cursor: default; }
.dw-armoire .dw-hanger__moves svg { width: 0.7em; height: 0.7em; stroke-width: 2.6; }
.dw-armoire .dw-rack__bulk {
    display: flex; align-items: center; gap: 0.45em; padding: 0.36em 0.45em 0.36em 0.73em; border-radius: 0.45em;
    background: var(--paper); box-shadow: 0 0 0 0.09em var(--brass);
}
.dw-armoire .dw-rack__bulk { flex-wrap: wrap; }
.dw-armoire .dw-rack__bulk[hidden] { display: none; }
.dw-armoire .dw-square--plain[aria-pressed="true"] { background: var(--brass); color: var(--ink); }
.dw-armoire .dw-square--plain[aria-pressed="true"]:hover:not(:disabled) { background: #d4ae56; }
.dw-armoire .dw-rack__bulk-count { flex: 1; min-width: 0; font-size: 0.68em; font-weight: 600; }
.dw-armoire .dw-rack__bulk label { display: flex; align-items: center; gap: 0.36em; font-size: 0.64em; color: var(--ink-3); }
.dw-armoire .dw-rack__bulk label select.dw-pick { font-size: 1em; }
.dw-armoire .dw-rack__bulk .dw-btn { height: 2.4em; padding: 0 1em; border-radius: 0.4em; }
.dw-armoire .dw-round {
    width: 1.64em; height: 1.64em; flex-shrink: 0; padding: 0; border: none; border-radius: 50%; background: var(--paper-2); color: var(--ink-2);
    display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 120ms ease;
}
.dw-armoire .dw-round:hover { background: #ddcca6; }
.dw-armoire .dw-round svg { width: 0.73em; height: 0.73em; }
.dw-armoire .dw-round--danger { background: var(--danger-bg); color: var(--danger); }
.dw-armoire .dw-round--danger:hover { background: #ebc0b6; }
.dw-armoire .dw-recents { display: flex; align-items: center; gap: 0.45em; min-width: 0; }
.dw-armoire .dw-recents .dw-kicker { margin: 0 0.33em; color: var(--cream-3); }
.dw-armoire .dw-recents__chips { display: flex; gap: 0.45em; min-width: 0; overflow: hidden; }
.dw-armoire .dw-chip-drawer {
    height: 3.14em; display: flex; align-items: center; gap: 0.57em; padding: 0 0.5em 0 1em; border: none; border-radius: 1.57em;
    background: var(--velvet-2); color: var(--cream); font-size: 0.64em; font-weight: 600; white-space: nowrap; cursor: pointer;
    box-shadow: inset 0 0 0 0.11em var(--velvet-line); min-width: 0;
}
.dw-armoire .dw-chip-drawer:hover { background: #4c2f33; }
.dw-armoire .dw-chip-drawer svg { width: 1.14em; height: 1.14em; }
.dw-armoire .dw-chip-drawer__name { overflow: hidden; text-overflow: ellipsis; max-width: 9em; }
.dw-armoire .dw-chip-drawer__badge {
    min-width: 2em; height: 2em; padding: 0 0.57em; display: flex; align-items: center; justify-content: center; border-radius: 1em;
    background: var(--velvet); color: var(--brass-hi); font-size: 0.93em; font-variant-numeric: tabular-nums;
}
.dw-armoire .dw-chip-drawer[aria-current="true"] { background: var(--brass); color: var(--ink); box-shadow: inset 0 0 0 0.11em var(--brass-hi), 0 0.21em 0 var(--brass-lo); }
.dw-armoire .dw-chip-drawer[aria-current="true"] .dw-chip-drawer__badge { background: var(--ink); }
.dw-armoire .dw-recents__all {
    margin-left: auto; height: 3.14em; display: flex; align-items: center; gap: 0.57em; padding: 0 1.14em; border: none; border-radius: 1.57em;
    background: none; color: var(--brass-hi); font-size: 0.64em; font-weight: 600; white-space: nowrap; cursor: pointer;
    box-shadow: inset 0 0 0 0.11em var(--brass-lo); flex-shrink: 0;
}
.dw-armoire .dw-recents__all:hover { background: rgba(230, 200, 120, 0.1); }
.dw-armoire .dw-recents__all svg { width: 1.14em; height: 1.14em; }

.dw-armoire .dw-chosen { min-height: 0; display: flex; flex-direction: column; gap: 0.73em; padding-top: 0.36em; }
.dw-armoire .dw-chosen__card {
    position: relative; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.64em; padding: 1.82em 1.27em 1.09em;
    border-radius: 0.73em 0.73em 0.55em 0.55em; box-shadow: 0 0.45em 1.09em rgba(0, 0, 0, 0.45), inset 0 0 0 0.07em var(--paper-line);
}
.dw-armoire .dw-chosen__card::before {
    content: ""; position: absolute; top: 0.64em; left: 50%; width: 0.73em; height: 0.73em; margin-left: -0.36em; border-radius: 50%;
    background: var(--wood); box-shadow: inset 0 0 0 0.14em var(--brass);
}
.dw-armoire .dw-chosen__row { display: flex; align-items: center; gap: 0.36em; }
.dw-armoire .dw-chosen__row .dw-kicker { flex: 1; color: #7a5a1c; }
.dw-armoire .dw-chosen__name { margin: 0; font-family: var(--dw-display-font); font-size: 1.64em; font-weight: 700; line-height: 1.08; overflow-wrap: anywhere; }
.dw-armoire .dw-chosen__where { margin: 0; font-size: 0.64em; color: var(--ink-3); overflow-wrap: anywhere; }
.dw-armoire .dw-chosen__rule { height: 1px; flex-shrink: 0; background: var(--paper-line); }
.dw-armoire .dw-chosen__wear { height: 3.06em; font-size: 0.77em; border-radius: 0.59em; box-shadow: 0 0.18em 0 var(--brass-lo); }
.dw-armoire .dw-chosen__wear svg { width: 1.18em; height: 1.18em; }
.dw-armoire .dw-chosen__pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45em; }
.dw-armoire .dw-chosen .dw-btn--line { height: 3.29em; font-size: 0.64em; border-radius: 0.71em; padding: 0 0.8em; }
.dw-armoire .dw-chosen .dw-btn--line span { overflow: hidden; text-overflow: ellipsis; }
.dw-armoire .dw-confirm { display: flex; flex-direction: column; gap: 0.45em; padding: 0.64em 0.64em 0.55em 0.73em; border-radius: 0.45em; background: var(--velvet); color: var(--cream); }
.dw-armoire .dw-confirm__ask { margin: 0; font-size: 0.73em; font-weight: 600; }
.dw-armoire .dw-confirm__note { margin: 0; font-size: 0.59em; line-height: 1.4; color: #d9c8a8; }
.dw-armoire .dw-confirm__pick {
    align-self: flex-start; padding: 0; border: none; background: none; font: inherit; font-size: 0.59em; color: var(--cream);
    text-decoration: underline; text-underline-offset: 0.2em; text-decoration-color: var(--velvet-line); cursor: pointer;
}
.dw-armoire .dw-confirm__pick:hover { text-decoration-color: currentColor; }
.dw-armoire .dw-confirm__buttons { display: flex; gap: 0.36em; }
.dw-armoire .dw-confirm .dw-btn { height: 2.93em; }
.dw-armoire .dw-confirm .dw-btn--ghost { color: var(--cream); font-weight: 500; box-shadow: inset 0 0 0 0.07em var(--velvet-line); }
.dw-armoire .dw-confirm .dw-btn--ghost:hover { background: rgba(255, 255, 255, 0.06); }
.dw-armoire .dw-confirm .dw-btn--gold { flex: 1; box-shadow: none; }
.dw-armoire .dw-lockrow { display: flex; align-items: center; gap: 0.45em; padding: 0.45em 0.55em; border-radius: 0.45em; background: var(--paper-2); color: var(--ink-2); }
.dw-armoire .dw-lockrow > svg { width: 0.82em; height: 0.82em; }
.dw-armoire .dw-lockrow__label { font-size: 0.64em; }
.dw-armoire .dw-lockrow select.dw-pick { flex: 1; min-width: 0; }
.dw-armoire .dw-lockrow .dw-round { background: var(--field); }
.dw-armoire .dw-chosen__note { margin: 0; font-size: 0.59em; line-height: 1.45; color: var(--ink-3); }
.dw-armoire .dw-chosen__none { margin: 0; font-family: var(--dw-display-font); font-size: 1.27em; font-weight: 600; }
.dw-armoire .dw-chosen__text { margin: 0; font-size: 0.64em; line-height: 1.5; color: var(--ink-3); }
.dw-armoire .dw-chosen__hint { margin: 0 0.27em; font-size: 0.59em; line-height: 1.5; color: #e7d8b8; }

/* The mirror: the character is drawn on BC's canvas, then copied into the glass. */
.dw-armoire .dw-mirror {
    min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 0.64em; padding: 0.82em; border-radius: 0.45em;
    background: var(--wood-2); box-shadow: inset 0 0 0 0.14em var(--wood-edge);
}
.dw-armoire .dw-mirror__frame {
    flex: 1; min-height: 0; width: 100%; padding: 0.64em; border-radius: 12.73em 12.73em 0.64em 0.64em;
    background: linear-gradient(135deg, #f0d78f, var(--brass-edge) 40%, #7a5a1c 75%, var(--brass)); box-shadow: 0 0.55em 1.27em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-mirror__glass {
    position: relative; height: 100%; overflow: hidden; border-radius: 12.09em 12.09em 0.27em 0.27em;
    background: radial-gradient(ellipse at 50% 35%, #f3ede2, #d8cdb9 70%, #bfb19a); box-shadow: inset 0 0 1.82em rgba(60, 40, 20, 0.35);
}
.dw-armoire .dw-mirror__glass::after {
    content: ""; position: absolute; top: -10%; left: 12%; width: 3.18em; height: 130%; pointer-events: none;
    background: rgba(255, 255, 255, 0.22); transform: rotate(18deg);
}
.dw-armoire .dw-mirror__canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.dw-armoire .dw-mirror__plate {
    max-width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.09em; padding: 0.36em 1em; border-radius: 0.27em;
    background: linear-gradient(var(--brass-hi), var(--brass-edge)); box-shadow: 0 0.14em 0 #7a5a1c; text-align: center;
}
.dw-armoire .dw-mirror__title { margin: 0; max-width: 100%; font-family: var(--dw-display-font); font-size: 0.91em; font-weight: 700; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-armoire .dw-mirror__hint { margin: 0; font-size: 0.55em; color: var(--wood-dark); }

/* Dossiers: the chest of drawers and the open drawer. */
.dw-armoire .dw-drawers-page { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 27.27em; gap: 0.91em; }
.dw-armoire .dw-commode {
    min-height: 0; display: flex; flex-direction: column; gap: 0.91em; padding: 1.27em 1.82em; border-radius: 0.45em;
    background:
        linear-gradient(var(--wood), var(--wood)) left bottom 5.45em / 100% 0.45em no-repeat,
        linear-gradient(#24160f, #2e1c13) left bottom / 100% 5.45em no-repeat,
        repeating-linear-gradient(90deg, #33202a 0 1.55em, #2c1b24 1.55em 3.09em);
    box-shadow: inset 0 0 0 0.14em var(--wood-edge);
}
.dw-armoire .dw-commode__head { display: flex; align-items: center; gap: 0.73em; }
.dw-armoire .dw-commode__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.36em; font-weight: 600; color: var(--cream); }
.dw-armoire .dw-commode__total { flex: 1; font-size: 0.64em; color: #bda986; }
.dw-armoire .dw-commode__head .dw-btn { border-radius: 0.4em; }
.dw-armoire .dw-commode__body { flex: 1; min-height: 0; display: flex; gap: 1.82em; }
.dw-armoire .dw-chest { flex: 0 0 29.09em; min-width: 0; min-height: 0; display: flex; flex-direction: column; gap: 0.73em; }
.dw-armoire .dw-chest__tools { display: flex; align-items: center; gap: 0.45em; }
.dw-armoire .dw-sorts { display: flex; padding: 0.14em; border-radius: 0.36em; background: #1f1410; box-shadow: inset 0 0 0 0.07em var(--velvet-line); }
.dw-armoire .dw-sorts button {
    height: 2.71em; padding: 0 1em; border: none; border-radius: 0.43em; background: none; color: var(--cream);
    font-size: 0.64em; font-weight: 600; white-space: nowrap; cursor: pointer;
}
.dw-armoire .dw-sorts button:hover:not([aria-pressed="true"]) { background: rgba(230, 200, 120, 0.1); }
.dw-armoire .dw-sorts button[aria-pressed="true"] { background: var(--brass); color: var(--ink); }
.dw-armoire .dw-chest__frame { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.dw-armoire .dw-chest__top {
    height: 0.82em; flex-shrink: 0; margin: 0 -0.55em; border-radius: 0.27em 0.27em 0.09em 0.09em;
    background: linear-gradient(#a06c44, #74492c); box-shadow: inset 0 0.09em 0 #b8825a, 0 0.27em 0.45em rgba(0, 0, 0, 0.45);
}
.dw-armoire .dw-chest__inside {
    flex: 1; min-height: 0; display: flex; gap: 0.36em; padding: 0.55em 0.36em 0.55em 0.55em;
    border-left: 0.64em solid #6b4429; border-right: 0.64em solid #6b4429; background: #2a1810;
    box-shadow: inset 0 0.45em 0.82em rgba(0, 0, 0, 0.5), 0 0.64em 1.18em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-chest__list {
    position: relative; flex: 1; min-width: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.45em; padding: 0.09em 0.36em 0.09em 0.09em;
    scrollbar-width: thin; scrollbar-color: #8a5c3a transparent;
}
.dw-armoire .dw-chest__group {
    margin: 0.27em 0.09em 0.09em; display: flex; align-items: center; gap: 0.83em; font-size: 0.55em; font-weight: 600;
    letter-spacing: 0.14em; text-transform: uppercase; color: var(--brass-hi);
}
.dw-armoire .dw-chest__group::after { content: ""; flex: 1; height: 1px; background: rgba(230, 200, 120, 0.22); }
.dw-armoire .dw-chest__tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.45em; }
.dw-armoire .dw-tile {
    height: 2.64em; min-width: 0; display: flex; align-items: center; gap: 0.55em; padding: 0 0.64em 0 0.73em; border: none; border-radius: 0.18em;
    background: linear-gradient(#7a4f30, #643f27); color: var(--paper); cursor: pointer; text-align: left;
    box-shadow: inset 0 0.05em 0 rgba(255, 255, 255, 0.12), inset 0 0 0 0.05em #8a5c3a, 0 0.09em 0 #140c08;
    transition: background 120ms ease;
}
.dw-armoire .dw-tile:hover { background: linear-gradient(#83563a, #6b442b); }
.dw-armoire .dw-tile[aria-pressed="true"] {
    background: linear-gradient(#86583a, #6e462b);
    box-shadow: inset 0 0 0 0.09em var(--brass-hi), 0 0 0 0.05em var(--wood-dark), 0 0.27em 0.55em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-tile__texts { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.09em; }
.dw-armoire .dw-tile__name { font-family: var(--dw-display-font); font-size: 0.86em; font-weight: 700; line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-armoire .dw-tile__count { display: flex; align-items: center; gap: 0.42em; font-size: 0.55em; font-weight: 500; color: var(--cream); }
.dw-armoire .dw-tile__count svg { width: 0.92em; height: 0.92em; color: var(--brass-hi); stroke-width: 2.6; }
.dw-armoire .dw-tile__knob {
    width: 0.73em; height: 0.73em; flex-shrink: 0; border-radius: 50%;
    background: radial-gradient(circle at 35% 35%, #f0d78f, var(--brass-edge) 60%, #7a5a1c); box-shadow: 0 0.09em 0 var(--wood-dark), 0 0 0 0.14em rgba(0, 0, 0, 0.18);
}
.dw-armoire .dw-chest__none { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.55em; padding: 1.82em 0.91em; text-align: center; }
.dw-armoire .dw-chest__none p { margin: 0; font-family: var(--dw-display-font); font-size: 1.09em; font-weight: 600; color: var(--paper); overflow-wrap: anywhere; }
.dw-armoire .dw-rail {
    flex-shrink: 0; width: 1.36em; overflow-y: auto; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly;
    padding: 0.18em 0 0.18em 0.27em; border-left: 1px solid rgba(230, 200, 120, 0.18); scrollbar-width: none;
}
.dw-armoire .dw-rail button {
    width: 2em; height: 1.67em; flex-shrink: 0; padding: 0; border: none; border-radius: 0.33em; background: none;
    font-size: 0.55em; font-weight: 600; color: var(--brass-hi); cursor: pointer;
}
.dw-armoire .dw-rail button:hover { background: rgba(230, 200, 120, 0.15); }
.dw-armoire .dw-chest__base {
    height: 1em; flex-shrink: 0; margin: 0 -0.27em; border-radius: 0.09em 0.09em 0.27em 0.27em;
    background: linear-gradient(var(--wood), var(--wood-edge)); box-shadow: inset 0 0.09em 0 #74492c, 0 0.36em 0.55em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-drawer {
    flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; border: 0.73em solid #6b4429; border-radius: 0.45em;
    background: radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1.6px) 0 0 / 0.45em 0.45em, #3a1d26;
    box-shadow: 0 0 0 0.09em var(--wood-edge), inset 0 0 0 0.09em var(--wood-edge), inset 0 0.73em 1.09em rgba(0, 0, 0, 0.5), 0 0.82em 1.55em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-drawer__head { display: flex; flex-direction: column; gap: 0.64em; padding: 1em 1.09em 0.82em; border-bottom: 1px solid rgba(230, 200, 120, 0.22); }
.dw-armoire .dw-drawer__head .dw-kicker { color: var(--brass-hi); }
.dw-armoire .dw-drawer__name { margin: 0.18em 0 0; font-family: var(--dw-display-font); font-size: 1.55em; font-weight: 700; line-height: 1.05; color: var(--paper); overflow-wrap: anywhere; }
.dw-armoire .dw-drawer__count { margin: 0.43em 0 0; font-size: 0.64em; color: #d9c8a8; }
.dw-armoire .dw-drawer__actions { display: flex; align-items: center; gap: 0.45em; }
.dw-armoire .dw-drawer__actions .dw-btn--gold { flex: 1; }
.dw-armoire .dw-drawer__list {
    flex: 1; min-height: 0; overflow-y: auto; padding: 0.91em 1.09em 1em; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45em 0.55em; align-content: start;
}
.dw-armoire .dw-slip {
    min-height: 2.73em; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 0.09em; padding: 0.36em 0.64em;
    border: none; border-radius: 0.27em; background: var(--paper); box-shadow: 0 0.14em 0 rgba(0, 0, 0, 0.35); cursor: pointer; text-align: left; color: var(--ink);
}
.dw-armoire .dw-slip:hover { background: var(--paper-hi); }
.dw-armoire .dw-slip__name {
    font-size: 0.64em; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere;
    overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.dw-armoire .dw-slip__meta { min-height: 1.3em; font-size: 0.55em; color: var(--ink-3); }
.dw-armoire .dw-drawer__empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.45em; padding: 1.09em; text-align: center; }
.dw-armoire .dw-drawer__empty > svg { width: 2.18em; height: 2.18em; color: var(--brass-edge); stroke-width: 1.5; }
.dw-armoire .dw-drawer__empty-title { margin: 0; font-family: var(--dw-display-font); font-size: 1.18em; font-weight: 600; color: var(--paper); }
.dw-armoire .dw-drawer__empty-text { margin: 0; max-width: 25.7em; font-size: 0.64em; line-height: 1.5; color: #d9c8a8; }

/* Sauvegarde & Réglages: the chest and the settings. */
.dw-armoire .dw-vault-page { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 27.27em; gap: 0.91em; }
.dw-armoire .dw-vault-col {
    min-height: 0; display: flex; flex-direction: column; gap: 0.91em; padding: 1.09em; border-radius: 0.45em;
    background: var(--velvet); box-shadow: inset 0 0 0 0.14em var(--wood-edge), inset 0 0.64em 1.55em rgba(0, 0, 0, 0.5);
}
.dw-armoire .dw-vault {
    flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border-radius: 0.55em;
    box-shadow: 0 0.45em 1.09em rgba(0, 0, 0, 0.45); transition: box-shadow 200ms ease;
}
.dw-armoire .dw-vault__head {
    display: flex; align-items: center; gap: 0.64em; padding: 0.82em 1.09em; background: #6b4429; border-bottom: 0.27em solid var(--brass); color: var(--cream);
}
.dw-armoire .dw-vault__head > svg { width: 1.36em; height: 1.36em; color: var(--brass-hi); stroke-width: 1.8; }
.dw-armoire .dw-vault__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.36em; font-weight: 700; line-height: 1; }
.dw-armoire .dw-vault__intro { margin: 0.29em 0 0; font-size: 0.64em; color: #e7d8b8; }
.dw-armoire .dw-vault__cells { flex: 1; min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
.dw-armoire .dw-cell { min-width: 0; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.45em; padding: 1em 1.09em 1.09em; }
.dw-armoire .dw-cell + .dw-cell { border-left: 1px solid var(--paper-line); }
.dw-armoire .dw-cell__badge {
    width: 2.36em; height: 2.36em; flex-shrink: 0; border-radius: 50%; background: var(--paper-2); color: #6b4429;
    display: flex; align-items: center; justify-content: center;
}
.dw-armoire .dw-cell__badge svg { width: 1.09em; height: 1.09em; }
.dw-armoire .dw-cell__title { margin: 0.22em 0 0; font-size: 0.82em; font-weight: 600; }
.dw-armoire .dw-cell__text { margin: 0; font-size: 0.64em; line-height: 1.45; color: var(--ink-3); }
.dw-armoire .dw-cell__spacer { flex: 1; }
.dw-armoire .dw-cell > .dw-btn { width: 100%; height: 3.2em; flex-shrink: 0; }
.dw-armoire .dw-cell--danger { background: var(--danger-bg); }
.dw-armoire .dw-cell--danger .dw-cell__badge { background: #ebc0b6; color: var(--danger); }
.dw-armoire .dw-cell--danger .dw-cell__title { color: #7d1d13; }
.dw-armoire .dw-cell--danger .dw-cell__text { color: #6a2a20; }
.dw-armoire .dw-cell .dw-seg { flex-wrap: wrap; gap: 0.36em; padding: 0; background: none; }
.dw-armoire .dw-cell .dw-seg__opt {
    flex: 0 0 auto; height: 2.93em; padding: 0 1.2em; border-radius: 1.47em; background: var(--paper-2); color: var(--ink-2); font-size: 0.68em;
}
.dw-armoire .dw-cell .dw-seg__opt:hover:not([aria-checked="true"]) { background: #ddcca6; }
.dw-armoire .dw-cell .dw-seg__opt[aria-checked="true"] { background: var(--brass); color: var(--ink); font-weight: 600; box-shadow: 0 0.13em 0 var(--brass-lo); }
.dw-armoire .dw-gauge { margin: 0; font-family: var(--dw-display-font); font-size: 2em; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.dw-armoire .dw-gauge span { font-size: 0.55em; color: var(--ink-3); }
.dw-armoire .dw-meter { height: 0.55em; flex-shrink: 0; overflow: hidden; border-radius: 0.27em; background: var(--paper-2); box-shadow: inset 0 0 0 1px var(--paper-line); }
.dw-armoire .dw-meter__fill { height: 100%; border-radius: 0.27em; background: linear-gradient(var(--brass-hi), var(--brass-edge)); }
.dw-armoire .dw-cell__strong { margin: 0; font-size: 0.64em; color: var(--ink-2); }
.dw-armoire .dw-cell__version { margin: 0; font-size: 0.68em; color: var(--ink-2); }

/* Compact (small screens, text 1.4x): fewer columns, the mirror narrower, and off the pages where it only decorates. */
.dw-armoire.dw-shell--compact .dw-wardrobe { grid-template-columns: minmax(0, 1fr) 16.5em 12.5em; gap: 0.64em; }
.dw-armoire.dw-shell--compact .dw-rack { padding: 0.64em; gap: 0.5em; }
.dw-armoire.dw-shell--compact .dw-rack__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.7em 0.55em; }
.dw-armoire.dw-shell--compact .dw-rack__tools .dw-btn--gold span { display: none; }
.dw-armoire.dw-shell--compact .dw-rack__tools .dw-btn--gold { width: 2.94em; padding: 0; }
.dw-armoire.dw-shell--compact .dw-hanger__paper { padding-left: 2.5em; }
.dw-armoire.dw-shell--compact .dw-hanger__tick { top: 2.7em; left: 0.5em; width: 1.45em; height: 1.45em; }
.dw-armoire.dw-shell--compact .dw-hanger__tick svg { width: 0.85em; height: 0.85em; }
.dw-armoire.dw-shell--compact .dw-recents .dw-kicker { display: none; }
.dw-armoire.dw-shell--compact .dw-chosen__card { padding: 1.5em 0.9em 0.9em; }
.dw-armoire.dw-shell--compact .dw-mirror { padding: 0.5em; }
.dw-armoire.dw-shell--compact .dw-mirror__frame { padding: 0.45em; }
.dw-armoire.dw-shell--compact .dw-mirror__hint { display: none; }
.dw-armoire.dw-shell--compact :is(.dw-drawers-page, .dw-vault-page) { grid-template-columns: minmax(0, 1fr); }
.dw-armoire.dw-shell--compact :is(.dw-drawers-page, .dw-vault-page) > .dw-mirror { display: none; }
.dw-armoire.dw-shell--compact .dw-commode { padding: 0.9em 1.1em; }
.dw-armoire.dw-shell--compact .dw-commode__body { gap: 1.1em; }
.dw-armoire.dw-shell--compact .dw-chest { flex-basis: 27em; }
.dw-armoire.dw-shell--compact .dw-chosen__hint { display: none; }
.dw-armoire.dw-shell--compact .dw-vault-col { overflow-y: auto; gap: 0.64em; padding: 0.64em; }
.dw-armoire.dw-shell--compact .dw-vault { flex: 0 0 auto; }
.dw-armoire.dw-shell--compact .dw-vault__head { padding: 0.55em 0.9em; }
.dw-armoire.dw-shell--compact .dw-cell { padding: 0.7em 0.9em 0.8em; }
.dw-armoire.dw-shell--compact .dw-confirm__pick { padding: 0.45em 0; font-size: 0.68em; }
.dw-armoire.dw-shell--compact .dw-brand { width: auto; }
.dw-armoire.dw-shell--compact .dw-brand__subtitle { display: none; }
.dw-armoire .dw-hanger__card, .dw-armoire .dw-tile, .dw-armoire .dw-slip { touch-action: manipulation; }

@media (prefers-reduced-motion: reduce) {
    .dw-armoire .dw-btn:active:not(:disabled) { transform: none; }
    .dw-armoire .dw-hanger__card:hover .dw-hanger__paper { transform: none; }
}
`;

export function ensureArmoireStyles(): void {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.append(style);
}
