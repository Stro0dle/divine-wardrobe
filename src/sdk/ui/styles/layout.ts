export const LAYOUT_CSS = `
.dw-shell { display: flex; flex-direction: column; padding: 1em 1.3em 1.1em; line-height: 1.38; position: relative; }
.dw-shell::before, .dw-shell::after {
    content: ""; position: absolute; pointer-events: none; z-index: 30; --len: 4.2em;
    background:
        linear-gradient(var(--dw-frame), var(--dw-frame)) left top / var(--len) 1.5px,
        linear-gradient(var(--dw-frame), var(--dw-frame)) left top / 1.5px var(--len),
        linear-gradient(var(--dw-frame), var(--dw-frame)) right top / var(--len) 1.5px,
        linear-gradient(var(--dw-frame), var(--dw-frame)) right top / 1.5px var(--len),
        linear-gradient(var(--dw-frame), var(--dw-frame)) left bottom / var(--len) 1.5px,
        linear-gradient(var(--dw-frame), var(--dw-frame)) left bottom / 1.5px var(--len),
        linear-gradient(var(--dw-frame), var(--dw-frame)) right bottom / var(--len) 1.5px,
        linear-gradient(var(--dw-frame), var(--dw-frame)) right bottom / 1.5px var(--len);
    background-repeat: no-repeat;
}
.dw-shell::before { inset: 0.45em; }
.dw-shell::after { inset: 0.8em; --len: 2.7em; opacity: 0.55; }
.dw-shell__header { display: flex; align-items: center; justify-content: space-between; gap: 1em; padding: 0 0.3em; }
.dw-shell--nav { padding: 0; position: relative; }
/* Above the page's .dw-el widgets (z-index 10). */
.dw-shell--nav .dw-shell__header { position: absolute; top: 0.9em; right: 1.1em; z-index: 20; padding: 0; }
.dw-shell--nav .dw-shell__body { margin-top: 0; }
.dw-brand { display: flex; align-items: center; gap: 0.85em; min-width: 0; }
.dw-brand__texts { min-width: 0; }
.dw-brand__mark { width: 2.4em; height: 2.4em; object-fit: contain; flex-shrink: 0; }
.dw-brand { gap: 0.6em; }
.dw-brand__title {
    margin: 0; font-family: var(--dw-display-font); font-size: 1.22em; font-weight: 600; letter-spacing: 0.01em; line-height: 1.2;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    color: var(--dw-accent);
}
.dw-brand__subtitle { margin: 0.05em 0 0; font-size: 0.8em; color: var(--dw-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-shell__body { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 1em; margin-top: 0.9em; }
.dw-shell__body--nav { display: grid; grid-template-columns: 15em minmax(0, 1fr); gap: 0; }
.dw-sidebar {
    display: flex; flex-direction: column; gap: 1.3em; min-height: 0; padding: 1em 0.75em;
    background: var(--dw-sidebar); border-right: 1px solid var(--dw-hairline);
}
.dw-sidebar .dw-brand { padding: 0 0.5em; }
/* Narrow sidebar: wrap long names instead of cutting them. */
.dw-sidebar .dw-brand__title { white-space: normal; overflow-wrap: anywhere; line-height: 1.1; }
.dw-sidebar .dw-brand__mark { width: 2.8em; height: 2.8em; }

.dw-iconbtn {
    width: 1.9em; height: 1.9em; border-radius: 50%; border: none; background: var(--dw-fill);
    color: var(--dw-muted); display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative;
    transition: background 150ms ease, color 150ms ease;
}
.dw-iconbtn:hover { background: rgba(180, 138, 44, 0.3); color: var(--dw-text); }
.dw-iconbtn:active { background: rgba(180, 138, 44, 0.4); }
.dw-iconbtn svg { width: 0.85em; height: 0.85em; }

.dw-nav { display: flex; flex-direction: column; gap: 0.1em; min-height: 0; overflow-y: auto; }
.dw-nav__item {
    display: flex; align-items: center; gap: 0.6em; width: 100%; padding: 0.32em 0.5em; border: none; border-radius: 0.45em;
    background: none; color: var(--dw-text); font: inherit; font-size: 0.9em; text-align: left; cursor: pointer;
}
.dw-nav__item { transition: background 120ms ease; }
.dw-nav__item:hover { background: var(--dw-hover); }
.dw-nav__item:active { background: var(--dw-press); }
.dw-nav__item[aria-current="page"]:hover { background: var(--dw-card); }
.dw-nav__item[aria-current="page"] { background: var(--dw-card); color: var(--dw-accent-2); font-weight: 600; box-shadow: inset 0 0 0 1px var(--dw-hairline); }
.dw-nav__tile {
    --dw-tile: var(--dw-accent);
    width: 1.55em; height: 1.55em; border-radius: 0.36em; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    background: var(--dw-tile); color: var(--dw-tile-ink, #fff);
}
.dw-nav__tile svg { width: 0.85em; height: 0.85em; }
.dw-nav__spacer { flex: 1; }
.dw-nav__note { padding: 0.6em 0.6em 0.2em; font-size: 0.72em; color: var(--dw-dim); }

.dw-column { display: flex; flex-direction: column; gap: 0.8em; min-height: 0; min-width: 0; padding: 1.05em 1.6em 1em; }
.dw-main { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; display: flex; flex-direction: column; gap: 1.4em; padding: 0 0.4em 1em 0; }
.dw-main:not(.dw-main--fill) > * { flex-shrink: 0; width: 100%; max-width: 62em; margin-inline: auto; }
.dw-footer {
    display: flex; align-items: center; justify-content: flex-end; gap: 0.7em;
    /* Aligns with .dw-main, which keeps 0.4em on the right for its scrollbar. */
    width: 100%; max-width: 62em; margin-left: max(0px, calc((100% - 62.4em) / 2));
    padding: 0.7em 0 0; border-top: 1px solid var(--dw-hairline);
}
.dw-footer__note { margin-right: auto; font-size: 0.8em; color: var(--dw-muted); }

.dw-page-head { display: flex; flex-direction: column; gap: 0.3em; padding: 0 0.6em; }
.dw-page-head__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.3em; font-weight: 600; letter-spacing: 0.01em; line-height: 1.2; color: var(--dw-accent-2); }
.dw-page-head::after { content: ""; height: 1px; margin-top: 0.3em; background: var(--dw-hairline); }
.dw-page-head__text { margin: 0; font-size: 0.82em; color: var(--dw-muted); }
.dw-grid { display: grid; gap: 1em; align-items: start; }
.dw-grid--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.dw-row { display: flex; align-items: center; gap: 0.6em; flex-wrap: wrap; }
.dw-row--end { justify-content: flex-end; }
.dw-stack { display: flex; flex-direction: column; gap: 0.6em; }
`;
