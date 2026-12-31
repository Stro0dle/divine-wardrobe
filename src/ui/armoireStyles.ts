/** Scoped to `.dw-armoire` so the Studio, dialogs and toasts keep the shared theme. Lengths: 2000 × 1000 board px / 22 (1em = 22 canvas px), or / the element's own font size once it sets one. */

const STYLE_ID = "dw-armoire-styles";

const CSS = `
.dw-armoire {
    --base: #303446; --panel: #292c3c; --deep: #232634; --raised: #414559; --edge: #1c1e2a;
    --ink: #e6eafc; --ink-2: #c6d0f5; --ink-3: #a5adce; --on: #232634; --on-2: #4c5069;
    --lav: #babbf1; --lav-hi: #cbccf6; --lav-lo: #7f80b8; --pink: #f288b7; --pink-lo: #b05c84; --pink-soft: #fce7f3;
    --line: rgba(198, 208, 245, 0.14); --danger: #f2a0a2; --danger-lo: #a35557;
    /* A white outline on a solid, blur-free underside. */
    --raise: 0 0 0 0.12em #fff, 0 0.36em 0 0.12em var(--pink);
    --raise-quiet: 0 0 0 0.09em var(--line), 0 0.3em 0 0.09em var(--edge);
    padding: 0.91em; background: var(--base); color: var(--ink); line-height: 1.35;
}
.dw-armoire::before { display: none; }
.dw-armoire::after { display: none; }
.dw-armoire > * { position: relative; z-index: 1; }
.dw-armoire :focus-visible { outline: 0.14em solid var(--pink); outline-offset: 0.1em; }
.dw-armoire button { font: inherit; }
.dw-armoire svg { flex-shrink: 0; }
.dw-armoire ::-webkit-scrollbar-thumb { background: rgba(198, 208, 245, 0.3); }

/* Header: brand, tabs, close. */
.dw-armoire .dw-shell__header {
    height: 3.6em; flex-shrink: 0; justify-content: flex-start; gap: 1.27em; padding: 0 0.7em 0 1.36em; margin: 0 0 1em;
    background: var(--panel); border-radius: 1.8em;
    box-shadow: var(--raise-quiet);
}
.dw-armoire .dw-brand { width: 16.36em; flex-shrink: 0; }
.dw-armoire .dw-brand__title { font-size: 1.55em; font-weight: 700; line-height: 1; color: var(--pink); }
.dw-armoire .dw-brand__subtitle { margin-top: 0.29em; font-size: 0.64em; color: var(--ink-3); }
.dw-armoire .dw-nav--tabs { flex: 1; min-width: 0; flex-direction: row; align-items: center; gap: 0.55em; overflow: visible; }
.dw-armoire .dw-nav--tabs .dw-nav__item {
    width: auto; height: 2.9em; gap: 0.63em; padding: 0 1.13em; border-radius: 1.45em;     font-size: 0.73em; font-weight: 600; letter-spacing: 0.01em; color: var(--ink-2); white-space: nowrap;
}
.dw-armoire .dw-nav--tabs .dw-nav__item:hover { background: var(--raised); color: #fff; }
.dw-armoire .dw-nav--tabs .dw-nav__item[aria-current="page"] {
    background: var(--lav); color: var(--on); font-weight: 700; box-shadow: none;}
.dw-armoire .dw-nav--tabs .dw-nav__tile { width: auto; height: auto; background: none; color: inherit; }
.dw-armoire .dw-nav--tabs .dw-nav__tile svg { width: 1.13em; height: 1.13em; }
.dw-armoire .dw-shell__header > .dw-iconbtn {
    width: 2.18em; height: 2.18em; margin-left: auto; background: var(--raised); color: var(--ink-2);     box-shadow: none;}
.dw-armoire .dw-shell__header > .dw-iconbtn:hover { background: var(--pink); color: var(--on); }
.dw-armoire .dw-shell__header > .dw-iconbtn svg { width: 0.91em; height: 0.91em; }
.dw-armoire .dw-shell__body { margin: 0; padding: 0; }
.dw-armoire .dw-column { flex: 1; min-height: 0; padding: 0; gap: 0; }
.dw-armoire .dw-main { padding: 0; gap: 0; overflow: hidden; }

/* Shared pieces. */
.dw-armoire :is(.dw-nav__item, .dw-btn, .dw-kicker, .dw-hanger__name, .dw-tile__name, .dw-tile__count, .dw-sorts button, .dw-seg__opt, .dw-cell__title, .dw-confirm__ask, .dw-rack__bulk-count) {
    font-family: var(--dw-display-font);
}
.dw-armoire .dw-paper { background: var(--panel); color: var(--ink); }
.dw-armoire .dw-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.53em; height: 2.93em; padding: 0 1.2em;
    border: none; border-radius: 1.47em; background: none; color: var(--ink-2); font-size: 0.68em; font-weight: 700;     cursor: pointer; white-space: nowrap; transition: background 120ms ease, transform 120ms ease, box-shadow 120ms ease;}
.dw-armoire .dw-btn svg { width: 1.2em; height: 1.2em; }
.dw-armoire .dw-btn:active:not(:disabled) { transform: translateY(0.2em); }
.dw-armoire .dw-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.dw-armoire .dw-btn--gold { background: var(--lav); color: var(--on); box-shadow: inset 0 0 0 0.13em #fff, 0 0.32em 0 var(--pink); }
.dw-armoire .dw-btn--gold:hover:not(:disabled) { background: var(--lav-hi); }
/* After the hover colour: pressed sinks onto its underside. */
.dw-armoire .dw-btn--gold:active:not(:disabled) { box-shadow: inset 0 0 0 0.13em #fff, 0 0.1em 0 var(--pink); }
.dw-armoire .dw-btn--line { box-shadow: inset 0 0 0 0.13em var(--lav); color: var(--lav); }
.dw-armoire .dw-btn--line:hover:not(:disabled) { background: rgba(186, 187, 241, 0.14); }
.dw-armoire .dw-btn--danger { color: var(--danger); box-shadow: inset 0 0 0 0.13em var(--danger); }
.dw-armoire .dw-btn--danger:hover:not(:disabled) { background: rgba(242, 160, 162, 0.14); }
.dw-armoire .dw-btn--dark { background: var(--raised); color: var(--ink); box-shadow: none; }
.dw-armoire .dw-btn--dark:hover:not(:disabled) { background: #51576d; }
.dw-armoire .dw-square {
    width: 2em; height: 2em; flex-shrink: 0; display: flex; align-items: center; justify-content: center; padding: 0;
    border: none; border-radius: 50%; background: var(--raised); color: var(--ink-2); cursor: pointer;
    box-shadow: none; transition: background 120ms ease;
}
.dw-armoire .dw-square:hover:not(:disabled) { background: #51576d; }
.dw-armoire .dw-square svg { width: 0.82em; height: 0.82em; }
.dw-armoire .dw-square--plain { background: none; box-shadow: none; color: var(--ink-2); }
.dw-armoire .dw-square--plain:hover:not(:disabled) { background: var(--raised); }
.dw-armoire .dw-square--rose { color: var(--danger); }
.dw-armoire .dw-square--dark { background: var(--raised); color: var(--ink-2); box-shadow: none; }
.dw-armoire .dw-square--pinned { background: var(--pink); color: var(--on); box-shadow: none; }
.dw-armoire .dw-square--pinned:hover:not(:disabled) { background: #f6a3c8; }
.dw-armoire .dw-search {
    flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.36em; height: 2em; padding: 0 0.64em;
    border-radius: 1em; background: var(--deep); color: var(--ink-3);
    box-shadow: inset 0 0 0 0.09em var(--line);
}
.dw-armoire .dw-search svg { width: 0.77em; height: 0.77em; }
.dw-armoire .dw-search input {
    flex: 1; min-width: 0; height: 100%; border: none; background: none; outline: none; padding: 0;
    font: inherit; font-size: 0.68em; color: var(--ink);
}
.dw-armoire .dw-search input::placeholder { color: var(--ink-3); }
.dw-armoire .dw-search:focus-within { box-shadow: 0 0 0 0.12em var(--pink); }
.dw-armoire select.dw-pick {
    height: 2.57em; padding: 0 2em 0 0.95em; border-radius: 1.29em; border: 0.11em solid var(--line);     background: var(--deep) no-repeat right 0.6em center / 0.55em auto; color: var(--ink); font: inherit; font-size: 0.64em;
    appearance: none; -webkit-appearance: none; cursor: pointer; color-scheme: dark;     background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14'%3E%3Cpath d='M2 5l3-3 3 3M2 9l3 3 3-3' fill='none' stroke='%23c6d0f5' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
}
.dw-armoire select.dw-pick:disabled { opacity: 0.55; cursor: not-allowed; }
.dw-armoire .dw-kicker { margin: 0; font-size: 0.55em; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
.dw-armoire .dw-display { font-family: var(--dw-display-font); }

/* Garde-robe: drawers, rack, chosen outfit, mirror. */
.dw-armoire .dw-wardrobe { flex: 1; min-height: 0; display: grid; grid-template-columns: 13.18em minmax(0, 1fr) 17.73em 20em; gap: 0.91em; padding: 0.12em 0.12em 0.5em; }
.dw-armoire .dw-rack {
    min-height: 0; display: flex; flex-direction: column; gap: 0.64em; padding: 0.91em; border-radius: 1.36em;     background: var(--panel); box-shadow: var(--raise-quiet);}
.dw-armoire .dw-rack__tools { display: flex; align-items: center; gap: 0.45em; position: relative; z-index: 3; }
.dw-armoire .dw-rack__head { display: flex; align-items: center; min-height: 2em; gap: 0.55em; padding: 0 0.18em; min-width: 0; }
.dw-armoire .dw-rack__title {
    min-width: 0; margin: 0; font-family: var(--dw-display-font); font-size: 1.18em; font-weight: 700; color: var(--ink);     white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dw-armoire .dw-rack__drawer { display: none; }
.dw-armoire .dw-rack__actions { display: flex; flex-shrink: 0; }
.dw-armoire .dw-rack__count { margin-left: auto; font-size: 0.59em; color: var(--ink-3); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dw-armoire .dw-rack__rod {
    height: 0.45em; margin: 0; border-radius: 0.27em; flex-shrink: 0;
    background: var(--lav); box-shadow: 0 0.14em 0 var(--lav-lo);}
.dw-armoire .dw-rack__grid {
    flex: 1; min-height: 0; overflow-y: auto; margin-top: -0.45em; padding: 0 0.2em 0.7em;     display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.82em 0.73em; align-content: start;
}
.dw-armoire .dw-rack__empty { grid-column: 1 / -1; margin: 2em 0 0; text-align: center; font-size: 0.68em; line-height: 1.5; color: var(--ink-3); }
.dw-armoire .dw-rack__empty p { margin: 0 auto; max-width: 30em; }
.dw-armoire .dw-rack__empty .dw-rack__empty-title { margin-bottom: 0.4em; font-family: var(--dw-display-font); font-size: 1.6em; font-weight: 700; color: var(--ink); }
.dw-armoire .dw-hanger { position: relative; min-width: 0; }
/* Hangers out of view skip layout and paint: a folder of hundreds stays quick to redraw. Only where their rings and shadows can still overflow. */
@supports (overflow-clip-margin: 1em) {
    .dw-armoire .dw-hanger { content-visibility: auto; contain-intrinsic-size: auto 5.6em; overflow-clip-margin: 1em; }
}
.dw-armoire .dw-hanger__card {
    width: 100%; display: flex; flex-direction: column; align-items: center; padding: 0; border: none; background: none;
    cursor: pointer; text-align: left; color: inherit;
}
.dw-armoire .dw-hanger__hook { width: 4.18em; height: 1.82em; fill: none; stroke: var(--lav); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.dw-armoire .dw-hanger__paper {
    width: 100%; min-height: 3.73em; margin-top: -0.18em; display: flex; flex-direction: column; justify-content: center; gap: 0.18em;
    padding: 0.55em 0.64em 0.45em 2.18em; border-radius: 0.91em; background: #fff;     box-shadow: 0 0.27em 0 var(--lav-lo); transition: background 120ms ease, box-shadow 160ms ease, transform 160ms ease;
}
.dw-armoire .dw-hanger__card:hover .dw-hanger__paper { background: #f3f3ff; transform: translateY(-0.09em); box-shadow: 0 0.36em 0 var(--lav-lo); }
.dw-armoire .dw-hanger--on .dw-hanger__paper { background: var(--pink-soft); box-shadow: 0 0 0 0.12em #fff, 0 0.32em 0 0.12em var(--pink); }
.dw-armoire .dw-hanger--ticked .dw-hanger__paper { box-shadow: 0 0.27em 0 var(--lav-lo); background: #e6e6fd; }
.dw-armoire .dw-hanger--ticked .dw-hanger__card:hover .dw-hanger__paper { background: #e6e6fd; }
.dw-armoire .dw-hanger--on .dw-hanger__card:hover .dw-hanger__paper { background: var(--pink-soft); transform: none; box-shadow: 0 0 0 0.12em #fff, 0 0.32em 0 0.12em var(--pink); }
.dw-armoire .dw-hanger__name {
    font-size: 0.68em; font-weight: 700; line-height: 1.25; color: var(--on); overflow-wrap: anywhere;
    overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.dw-armoire .dw-hanger__meta { min-height: 1.3em; font-size: 0.55em; color: var(--on-2); }
.dw-armoire .dw-hanger__where { font-size: 0.55em; font-weight: 600; color: #8d3f66; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-armoire .dw-hanger__tick {
    position: absolute; top: 2.95em; left: 0.55em; width: 1.09em; height: 1.09em; padding: 0; border-radius: 0.36em;     border: 0.1em solid var(--lav-lo); background: #fff; color: var(--on);     display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.dw-armoire .dw-hanger__tick svg { width: 0.64em; height: 0.64em; stroke-width: 3; opacity: 0; transform: scale(0.6); transition: opacity 120ms ease, transform 160ms ease; }
.dw-armoire .dw-hanger__tick:hover { border-color: var(--pink-lo); }
.dw-armoire .dw-hanger--ticked .dw-hanger__tick { background: var(--lav); }
.dw-armoire .dw-hanger--ticked .dw-hanger__tick svg { opacity: 1; transform: none; }
.dw-armoire .dw-hanger__moves { position: absolute; top: 1.95em; right: 0.3em; display: flex; gap: 0.15em; }
.dw-armoire .dw-hanger__moves button {
    width: 1.27em; height: 1.27em; padding: 0; border: none; border-radius: 50%; background: var(--raised); color: var(--ink);     display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.dw-armoire .dw-hanger__moves button:hover:not(:disabled) { background: var(--pink); color: var(--on); }
.dw-armoire .dw-hanger__moves button:disabled { opacity: 0.35; cursor: default; }
.dw-armoire .dw-hanger__moves svg { width: 0.7em; height: 0.7em; stroke-width: 2.6; }
.dw-armoire .dw-rack__bulk {
    display: flex; align-items: center; gap: 0.3em; padding: 0.36em 0.3em 0.36em 0.73em; border-radius: 1.2em;     background: var(--raised); box-shadow: none;}
.dw-armoire .dw-rack__bulk { flex-wrap: wrap; }
.dw-armoire .dw-rack__bulk[hidden] { display: none; }
.dw-armoire .dw-square--plain[aria-pressed="true"] { background: var(--lav); color: var(--on); }
.dw-armoire .dw-square--plain[aria-pressed="true"]:hover:not(:disabled) { background: var(--lav-hi); }
.dw-armoire .dw-rack__bulk-count { flex: 1 0 auto; color: var(--ink); font-size: 0.68em; font-weight: 600; }
.dw-armoire .dw-rack__bulk label { display: flex; align-items: center; gap: 0.36em; font-size: 0.64em; color: var(--ink-2); }
.dw-armoire .dw-rack__bulk label select.dw-pick { font-size: 1em; }
.dw-armoire .dw-rack__bulk :is(.dw-square, .dw-round) { width: 1.4em; height: 1.4em; }
.dw-armoire .dw-rack__bulk label select.dw-pick { width: 10.6em; }
.dw-armoire .dw-rack__bulk .dw-btn { height: 2.4em; padding: 0 0.75em; border-radius: 1.2em; }
.dw-armoire .dw-round {
    width: 1.64em; height: 1.64em; flex-shrink: 0; padding: 0; border: none; border-radius: 50%; background: var(--raised); color: var(--ink-2);     display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 120ms ease;
}
.dw-armoire .dw-round:hover { background: #51576d; }
.dw-armoire .dw-round svg { width: 0.73em; height: 0.73em; }
.dw-armoire .dw-round--danger { background: rgba(242, 160, 162, 0.18); color: var(--danger); }
.dw-armoire .dw-round--danger:hover { background: rgba(242, 160, 162, 0.32); }
.dw-armoire .dw-chosen { min-height: 0; display: flex; flex-direction: column; gap: 1em; }
.dw-armoire .dw-chosen__card {
    position: relative; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.64em; padding: 1.09em 1.27em 1.2em;     border-radius: 1.36em; box-shadow: var(--raise);}
.dw-armoire .dw-chosen__row { display: flex; align-items: center; gap: 0.36em; }
.dw-armoire .dw-chosen__row .dw-kicker { flex: 1; color: var(--pink); }
.dw-armoire .dw-chosen__name { margin: 0; font-family: var(--dw-display-font); font-size: 1.64em; font-weight: 700; line-height: 1.08; overflow-wrap: anywhere; }
.dw-armoire .dw-chosen__where { margin: 0; font-size: 0.64em; color: var(--ink-3); overflow-wrap: anywhere; }
.dw-armoire .dw-chosen__rule { height: 1px; flex-shrink: 0; background: var(--line); }
.dw-armoire .dw-chosen__wear { height: 3.06em; font-size: 0.77em; border-radius: 1.53em; box-shadow: inset 0 0 0 0.13em #fff, 0 0.32em 0 var(--pink); margin-bottom: 0.3em; }
.dw-armoire .dw-chosen__wear:active:not(:disabled) { box-shadow: inset 0 0 0 0.13em #fff, 0 0.1em 0 var(--pink); }
.dw-armoire .dw-chosen__wear svg { width: 1.18em; height: 1.18em; }
.dw-armoire .dw-chosen__pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.45em; }
.dw-armoire .dw-chosen .dw-btn--line { height: 3.29em; font-size: 0.64em; border-radius: 1.65em; padding: 0 0.8em; }
.dw-armoire .dw-chosen .dw-btn--line span { overflow: hidden; text-overflow: ellipsis; }
.dw-armoire .dw-confirm { display: flex; flex-direction: column; gap: 0.45em; padding: 0.64em 0.64em 0.55em 0.73em; border-radius: 0.91em; background: var(--deep); color: var(--ink); }
.dw-armoire .dw-confirm__ask { margin: 0; font-size: 0.73em; font-weight: 600; }
.dw-armoire .dw-confirm__note { margin: 0; font-size: 0.59em; line-height: 1.4; color: var(--ink-3); }
.dw-armoire .dw-confirm__pick {
    align-self: flex-start; padding: 0; border: none; background: none; font: inherit; font-size: 0.59em; color: var(--ink-2);     text-decoration: underline; text-underline-offset: 0.2em; text-decoration-color: var(--lav-lo); cursor: pointer;
}
.dw-armoire .dw-confirm__pick:hover { text-decoration-color: currentColor; }
.dw-armoire .dw-confirm__buttons { display: flex; gap: 0.36em; }
.dw-armoire .dw-confirm .dw-btn { height: 2.93em; }
.dw-armoire .dw-confirm .dw-btn--ghost { color: var(--ink-2); font-weight: 600; box-shadow: inset 0 0 0 0.11em var(--line); }
.dw-armoire .dw-confirm .dw-btn--ghost:hover { background: rgba(255, 255, 255, 0.06); }
.dw-armoire .dw-confirm .dw-btn--gold { flex: 1; box-shadow: none; }
.dw-armoire .dw-lockrow { display: flex; align-items: center; gap: 0.45em; padding: 0.4em 0.45em 0.4em 0.75em; border-radius: 1.2em; background: var(--raised); color: var(--ink-2); }
.dw-armoire .dw-lockrow > svg { width: 0.82em; height: 0.82em; }
.dw-armoire .dw-lockrow__label { font-size: 0.64em; }
.dw-armoire .dw-lockrow select.dw-pick { flex: 1; min-width: 0; }
.dw-armoire .dw-lockrow .dw-round { background: var(--deep); }
.dw-armoire .dw-chosen__note { margin: 0; font-size: 0.59em; line-height: 1.45; color: var(--ink-3); }
.dw-armoire .dw-chosen__none { margin: 0; font-family: var(--dw-display-font); font-size: 1.27em; font-weight: 700; }
.dw-armoire .dw-chosen__text { margin: 0; font-size: 0.64em; line-height: 1.5; color: var(--ink-3); }
.dw-armoire .dw-chosen__hint { margin: 0 0.27em; font-size: 0.59em; line-height: 1.5; color: var(--ink-3); }

/* The mirror, framed like an instant photo: the character is drawn on BC's canvas, then copied into the glass. */
.dw-armoire .dw-mirror {
    min-height: 0; display: flex; flex-direction: column; align-items: center; gap: 0.55em; padding: 0.73em 0.73em 0.64em; border-radius: 1.36em;     background: #fff; box-shadow: 0 0.36em 0 var(--pink-lo);}
.dw-armoire .dw-mirror__frame {
    flex: 1; min-height: 0; width: 100%; padding: 0; border-radius: 0.91em;     background: none; box-shadow: none;}
.dw-armoire .dw-mirror__glass {
    position: relative; height: 100%; overflow: hidden; border-radius: 0.91em;     background: #d5daf3; box-shadow: none;}
.dw-armoire .dw-mirror__canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.dw-armoire .dw-mirror__plate {
    max-width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.09em; padding: 0.1em 0.5em;     text-align: center;
}
.dw-armoire .dw-mirror__title { margin: 0; max-width: 100%; font-family: var(--dw-display-font); font-size: 0.91em; font-weight: 700; color: var(--on); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-armoire .dw-mirror__hint { margin: 0; font-size: 0.55em; color: var(--on-2); }

/* The drawers, beside the rack. */
.dw-armoire .dw-drawers {
    min-height: 0; display: flex; flex-direction: column; gap: 0.55em; padding: 0.91em 0.64em 0.64em; border-radius: 1.36em;     background: var(--panel); box-shadow: var(--raise-quiet);}
.dw-armoire .dw-drawers__head { display: flex; align-items: center; gap: 0.45em; padding-left: 0.27em; }
.dw-armoire .dw-drawers__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.18em; font-weight: 700; color: var(--ink); }
.dw-armoire .dw-drawers__total { flex: 1; font-size: 0.64em; color: var(--ink-3); font-variant-numeric: tabular-nums; }
.dw-armoire .dw-sorts { display: flex; padding: 0.14em; border-radius: 1em; background: var(--deep); box-shadow: none; }
.dw-armoire .dw-sorts button {
    flex: 1; height: 2.5em; padding: 0 0.4em; border: none; border-radius: 1.25em; background: none; color: var(--ink-2);     font-size: 0.6em; font-weight: 600; white-space: nowrap; cursor: pointer;
}
.dw-armoire .dw-sorts button:hover:not([aria-pressed="true"]) { background: var(--raised); }
.dw-armoire .dw-sorts button[aria-pressed="true"] { background: var(--lav); color: var(--on); }
.dw-armoire .dw-drawers__list {
    position: relative; flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.27em; padding: 0.14em;
    scrollbar-width: thin; scrollbar-color: var(--raised) transparent;}
.dw-armoire .dw-drawers__rule { width: 100%; height: 1px; flex-shrink: 0; margin: 0.23em 0; border: none; background: var(--line); }
.dw-armoire .dw-drawers__none { margin: 0.8em 0.4em; font-size: 0.68em; color: var(--ink-3); overflow-wrap: anywhere; }
.dw-armoire .dw-drawers__create {
    display: flex; align-items: center; gap: 0.5em; flex-shrink: 0; margin-top: 0.4em; padding: 0.7em 0.8em; border: 0.13em dashed var(--lav-lo); border-radius: 1.2em;     background: none; color: var(--lav); font-size: 0.64em; font-weight: 600; text-align: left; overflow-wrap: anywhere; cursor: pointer;
}
.dw-armoire .dw-drawers__create:hover { background: rgba(186, 187, 241, 0.12); }
.dw-armoire .dw-drawers__create svg { width: 1.14em; height: 1.14em; }
.dw-armoire .dw-drawers__create span { min-width: 0; }
.dw-armoire .dw-tile {
    height: 1.73em; flex-shrink: 0; min-width: 0; display: flex; align-items: center; gap: 0.36em; padding: 0 0.36em 0 0.64em; border: none; border-radius: 0.86em;     background: var(--raised); color: var(--ink); cursor: pointer; text-align: left;
    box-shadow: none; transition: background 120ms ease;
}
.dw-armoire .dw-tile:hover { background: #51576d; }
.dw-armoire .dw-tile > svg { width: 0.5em; height: 0.5em; color: var(--pink); stroke-width: 2.6; }
.dw-armoire .dw-tile__name { flex: 1; min-width: 0; font-size: 0.68em; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-armoire .dw-tile__count {
    min-width: 2.2em; padding: 0.15em 0.5em; border-radius: 1em; background: var(--panel); color: var(--ink-2);     font-size: 0.55em; font-weight: 600; text-align: center; font-variant-numeric: tabular-nums;
}
.dw-armoire .dw-tile__count--none { opacity: 0.6; }
.dw-armoire .dw-tile[aria-current="true"] { background: var(--pink); color: var(--on); box-shadow: inset 0 0 0 0.1em #fff; }
.dw-armoire .dw-tile[aria-current="true"] > svg { color: var(--on); }
.dw-armoire .dw-tile[aria-current="true"] .dw-tile__count { background: var(--on); opacity: 1; color: #fff; }

/* Sauvegarde & Réglages: the chest and the settings. */
.dw-armoire .dw-vault-page { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 20em; gap: 0.91em; padding: 0.12em 0.12em 0.5em; }
.dw-armoire .dw-vault-col { min-height: 0; display: flex; flex-direction: column; gap: 1.1em; }
.dw-armoire .dw-vault {
    flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; border-radius: 1.36em;     box-shadow: var(--raise); transition: box-shadow 200ms ease;
}
.dw-armoire .dw-vault__head {
    display: flex; align-items: center; gap: 0.64em; padding: 0.82em 1.09em; background: var(--panel); border-bottom: 1px solid var(--line); color: var(--ink);}
.dw-armoire .dw-vault__head > svg { width: 1.36em; height: 1.36em; color: var(--pink); stroke-width: 1.8; }
.dw-armoire .dw-vault__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.36em; font-weight: 700; line-height: 1; }
.dw-armoire .dw-vault__intro { margin: 0.29em 0 0; font-size: 0.64em; color: var(--ink-3); }
.dw-armoire .dw-vault__cells { flex: 1; min-height: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); }
.dw-armoire .dw-cell { min-width: 0; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 0.45em; padding: 1em 1.09em 1.09em; }
.dw-armoire .dw-cell + .dw-cell { border-left: 1px solid var(--line); }
.dw-armoire .dw-cell__badge {
    width: 2.36em; height: 2.36em; flex-shrink: 0; border-radius: 50%; background: var(--lav); color: var(--on);     display: flex; align-items: center; justify-content: center;
}
.dw-armoire .dw-cell__badge svg { width: 1.09em; height: 1.09em; }
.dw-armoire .dw-cell__title { margin: 0.22em 0 0; font-size: 0.82em; font-weight: 700; }
.dw-armoire .dw-cell__text { margin: 0; font-size: 0.64em; line-height: 1.45; color: var(--ink-3); }
.dw-armoire .dw-cell__spacer { flex: 1; }
.dw-armoire .dw-cell > .dw-btn { width: 100%; height: 3.2em; flex-shrink: 0; }
.dw-armoire .dw-cell--danger { background: rgba(231, 130, 132, 0.12); }
.dw-armoire .dw-cell--danger .dw-cell__badge { background: var(--danger); color: var(--on); }
.dw-armoire .dw-cell--danger .dw-cell__title { color: #f7c3c4; }
.dw-armoire .dw-cell--danger .dw-cell__text { color: #e3c3cf; }
.dw-armoire .dw-cell .dw-seg { flex-wrap: wrap; gap: 0.36em; padding: 0; background: none; }
.dw-armoire .dw-cell .dw-seg__opt {
    flex: 0 0 auto; height: 2.93em; padding: 0 1.2em; border-radius: 1.47em; background: var(--raised); color: var(--ink-2); font-size: 0.68em;
}
.dw-armoire .dw-cell .dw-seg__opt:hover:not([aria-checked="true"]) { background: #51576d; }
.dw-armoire .dw-cell .dw-seg__opt[aria-checked="true"] { background: var(--lav); color: var(--on); font-weight: 700; box-shadow: none; }
.dw-armoire .dw-gauge { margin: 0; font-family: var(--dw-display-font); font-size: 2em; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.dw-armoire .dw-gauge span { font-size: 0.55em; color: var(--ink-3); }
.dw-armoire .dw-meter { height: 0.55em; flex-shrink: 0; overflow: hidden; border-radius: 0.27em; background: var(--deep); box-shadow: none; }
.dw-armoire .dw-meter__fill { height: 100%; border-radius: 0.27em; background: var(--pink); }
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
.dw-armoire.dw-shell--compact .dw-drawers { display: none; }
.dw-armoire.dw-shell--compact .dw-rack__head:not(.dw-rack__head--search) .dw-rack__title { display: none; }
.dw-armoire.dw-shell--compact .dw-rack__drawer { display: block; flex: 1; min-width: 0; }
.dw-armoire.dw-shell--compact .dw-chosen__card { padding: 0.9em; }
.dw-armoire.dw-shell--compact .dw-mirror { padding: 0.5em; }
.dw-armoire.dw-shell--compact .dw-mirror__frame { padding: 0; }
.dw-armoire.dw-shell--compact .dw-mirror__hint { display: none; }
.dw-armoire.dw-shell--compact .dw-vault-page { grid-template-columns: minmax(0, 1fr); }
.dw-armoire.dw-shell--compact .dw-vault-page > .dw-mirror { display: none; }
.dw-armoire.dw-shell--compact .dw-chosen__hint { display: none; }
.dw-armoire.dw-shell--compact .dw-vault-col { overflow-y: auto; gap: 0.64em; padding: 0.12em 0.12em 0.5em; }
.dw-armoire.dw-shell--compact .dw-vault { flex: 0 0 auto; }
.dw-armoire.dw-shell--compact .dw-vault__head { padding: 0.55em 0.9em; }
.dw-armoire.dw-shell--compact .dw-cell { padding: 0.7em 0.9em 0.8em; }
.dw-armoire.dw-shell--compact .dw-confirm__pick { padding: 0.45em 0; font-size: 0.68em; }
.dw-armoire.dw-shell--compact .dw-brand { width: auto; }
.dw-armoire.dw-shell--compact .dw-brand__subtitle { display: none; }
.dw-armoire .dw-hanger__card, .dw-armoire .dw-tile { touch-action: manipulation; }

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
