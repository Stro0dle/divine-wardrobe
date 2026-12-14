/** No backdrop-filter over BC's canvas (repaints every frame); real blur only on modal and toasts. */

const STYLE_ID = "dw-sdk-styles";

const CSS = `
:root {
    --dw-ui-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif;
    --dw-display-font: "Palatino Linotype", "Book Antiqua", Palatino, "Cormorant Garamond", Georgia, serif;
    --dw-sidebar: #d6c8aa;
    --dw-card: #e8ddc5;
    --dw-card-2: #dfd3b8;
    --dw-fill: rgba(180, 138, 44, 0.12);
    --dw-fill-2: rgba(180, 138, 44, 0.07);
    --dw-field: #efe6d2;
    --dw-line: rgba(122, 92, 30, 0.2);
    --dw-line-strong: rgba(180, 138, 44, 0.5);
    --dw-hairline: #bfa267;
    --dw-text: #0f0b06;
    --dw-muted: rgba(15, 11, 6, 0.86);
    --dw-dim: rgba(15, 11, 6, 0.62);
    --dw-accent: #5e420b;
    --dw-accent-2: #523908;
    --dw-accent-fill: #b38a35;
    --dw-accent-hover: #9f7a2c;
    --dw-accent-ink: #ffffff;
    --dw-accent-soft: rgba(201, 162, 74, 0.14);
    --dw-frame: #a98434;
    --dw-ok: #2e8b45;
    --dw-info: #2f6fd6;
    --dw-info-text: #1f55b0;
    --dw-warn: #c77700;
    --dw-danger: #c8402f;
    --dw-danger-text: #9a1d16;
    --dw-ease: cubic-bezier(0.32, 0.72, 0, 1);
    --dw-hover: rgba(180, 138, 44, 0.18);
    --dw-press: rgba(180, 138, 44, 0.28);
    --dw-danger-hover: rgba(200, 64, 47, 0.14);
}
.dw-el {
    box-sizing: border-box; font-family: var(--dw-ui-font); color: var(--dw-text); z-index: 10;
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
}
.dw-el *, .dw-el *::before, .dw-el *::after { box-sizing: border-box; }
.dw-el svg { flex-shrink: 0; }
.dw-icon { width: 1em; height: 1em; overflow: visible; }
.dw-el[hidden], .dw-el [hidden] { display: none !important; }
.dw-el ::-webkit-scrollbar { width: 0.45em; height: 0.45em; }
.dw-el ::-webkit-scrollbar-thumb { background: rgba(180, 138, 44, 0.35); border-radius: 1em; }
.dw-el ::-webkit-scrollbar-track { background: transparent; }
.dw-el :focus-visible { outline: 0.15em solid var(--dw-accent); outline-offset: 0.12em; }
.dw-el .dw-input:focus-visible, .dw-input:focus-visible { outline: none; }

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

.dw-section { display: flex; flex-direction: column; gap: 0.4em; }
.dw-section__head { display: flex; align-items: flex-end; gap: 0.7em; padding: 0 0.6em; min-height: 1.4em; }
.dw-section__title { margin: 0; font-size: 0.74em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--dw-accent); }
.dw-section__aside { margin-left: auto; display: flex; gap: 0.2em; align-items: center; }
.dw-section__body {
    display: flex; flex-direction: column; padding: 0.1em 0.85em;
    background: var(--dw-card); border: 1px solid var(--dw-hairline); border-radius: 0.65em;
    box-shadow: 0 0.1em 0.35em rgba(120, 90, 30, 0.08);
}
.dw-section__body > :not(.dw-switch):not(.dw-form-row):not(.dw-link-row) { margin: 0.65em 0; }
.dw-section__body > :is(.dw-button:not(.dw-button--wide), .dw-seg) { align-self: flex-start; }
.dw-section__body > :is(.dw-switch, .dw-form-row, .dw-link-row) + :is(.dw-switch, .dw-form-row, .dw-link-row) { border-top: 1px solid var(--dw-line); }
.dw-section__description { margin: 0; padding: 0 0.6em; font-size: 0.78em; line-height: 1.4; color: var(--dw-muted); white-space: pre-line; }
.dw-placeholder { padding: 1.2em 0; }

.dw-form-row { display: flex; align-items: center; justify-content: space-between; gap: 1em; min-height: 2.7em; padding: 0.45em 0; }
.dw-form-row__texts { flex: 1; min-width: 0; }
.dw-form-row__label { margin: 0; font-size: 0.92em; overflow-wrap: anywhere; }
.dw-form-row__description { margin: 0.1em 0 0; font-size: 0.78em; color: var(--dw-muted); }
.dw-form-row__control { display: flex; align-items: center; gap: 0.4em; flex-shrink: 0; }
.dw-form-row__value { color: var(--dw-muted); font-size: 0.92em; text-align: right; }
.dw-form-row--off .dw-form-row__label { color: var(--dw-dim); }
.dw-form-row:has(select:disabled) .dw-form-row__label { color: var(--dw-dim); }
.dw-mark { display: flex; width: 1em; justify-content: center; }
.dw-mark svg { width: 0.9em; height: 0.9em; }
.dw-mark--on { color: var(--dw-ok); }
.dw-mark--off { color: var(--dw-dim); }

.dw-text { margin: 0; line-height: 1.45; white-space: pre-line; overflow-wrap: anywhere; }
.dw-text--muted { color: var(--dw-muted); font-size: 0.86em; }
.dw-text--small { font-size: 0.78em; color: var(--dw-muted); }
.dw-text--callout, .dw-text--warning, .dw-text--danger, .dw-text--success { font-size: 0.8em; }
.dw-text--callout { color: var(--dw-muted); }
.dw-text--warning { color: #8a4a00; }
.dw-text--danger { color: var(--dw-danger-text); }
.dw-text--success { color: var(--dw-ok); }

.dw-button {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.4em; position: relative;
    padding: 0.36em 0.9em; border-radius: 0.45em; border: none;
    background: transparent; color: var(--dw-accent-2); font: inherit; font-size: 0.86em; font-weight: 600;
    cursor: pointer; text-decoration: none; text-align: center; line-height: 1.25; user-select: none; white-space: nowrap;
    box-shadow: inset 0 0 0 1.5px var(--dw-accent-fill);
    transition: background 120ms ease, color 120ms ease, filter 120ms ease;
}
.dw-button:hover { background: var(--dw-hover); }
.dw-button:active { background: var(--dw-press); }
.dw-button svg, .dw-button img { width: 1em; height: 1em; object-fit: contain; }
.dw-button--primary { background: var(--dw-accent-fill); color: var(--dw-accent-ink); }
.dw-button--primary:hover { background: var(--dw-accent-hover); box-shadow: inset 0 0 0 1.5px var(--dw-accent-hover); }
.dw-button--primary:active { background: #8c6b24; box-shadow: inset 0 0 0 1.5px #8c6b24; }
.dw-button--ghost { background: transparent; box-shadow: none; color: var(--dw-accent-2); }
.dw-button--ghost:hover { background: var(--dw-hover); }
.dw-button--danger { background: transparent; color: var(--dw-danger-text); box-shadow: inset 0 0 0 1.5px rgba(200, 64, 47, 0.6); }
.dw-button--danger:hover { background: var(--dw-danger-hover); }
.dw-button--destructive { color: var(--dw-danger-text); }
.dw-button--icon { padding: 0.4em; }
.dw-button--wide { width: 100%; padding-block: 0.55em; }
.dw-button[aria-disabled="true"], .dw-button:disabled { opacity: 0.55; cursor: not-allowed; }
.dw-button[aria-disabled="true"]:hover, .dw-button:disabled:hover { background: transparent; }
.dw-button--primary:is([aria-disabled="true"], :disabled):hover { background: var(--dw-accent-fill); box-shadow: inset 0 0 0 1.5px var(--dw-accent-fill); }

.dw-button.dw-link-row {
    display: flex; width: 100%; justify-content: space-between; padding: 0.75em 0; border-radius: 0; background: none; box-shadow: none;
    color: var(--dw-text); font-size: 0.92em; font-weight: 400; text-align: left;
}
.dw-button.dw-link-row::after { content: "›"; color: var(--dw-dim); font-size: 1.3em; line-height: 0.8; }
.dw-button.dw-link-row--external::after { content: "↗"; font-size: 1em; line-height: 1; }
.dw-button.dw-link-row:hover { background: none; color: var(--dw-accent-2); }
.dw-button.dw-link-row:hover::after { color: var(--dw-accent-2); }

.dw-tooltip {
    position: absolute; top: 50%; transform: translateY(-50%); white-space: nowrap; pointer-events: none; z-index: 5;
    background: rgba(43, 36, 24, 0.95); color: #fbf7ee; border: 1px solid rgba(43, 36, 24, 0.95);
    box-shadow: 0 0.3em 1em rgba(0, 0, 0, 0.35);
    padding: 0.35em 0.65em; border-radius: 0.5em; font-size: 0.75em; font-weight: 500; opacity: 0; transition: opacity 150ms ease;
}
.dw-tooltip--left { right: calc(100% + 0.6em); }
.dw-tooltip--right { left: calc(100% + 0.6em); }
.dw-tooltip--top { top: auto; bottom: calc(100% + 0.5em); left: 50%; transform: translateX(-50%); }
/* For buttons at the top of a clipped area, where a top tooltip would be cut. */
.dw-tooltip--bottom { top: calc(100% + 0.5em); left: 50%; transform: translateX(-50%); }
:hover > .dw-tooltip { opacity: 1; transition-delay: 250ms; }

.dw-input {
    box-sizing: border-box; width: 100%; padding: 0.4em 0.65em; border-radius: 0.45em; border: 1px solid var(--dw-hairline);
    background: var(--dw-field); color: var(--dw-text); font: inherit; font-size: 0.9em; outline: none; resize: none;
    color-scheme: light; transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease;
}
.dw-input:hover:not(:disabled):not(:focus) { border-color: var(--dw-accent-fill); }
.dw-input:focus { border-color: var(--dw-accent-fill); box-shadow: 0 0 0 0.2em rgba(201, 162, 74, 0.25); }
.dw-input::placeholder { color: var(--dw-dim); }
.dw-input:disabled { opacity: 0.62; cursor: not-allowed; }
textarea.dw-input { line-height: 1.5; }
.dw-input--valid { border-color: var(--dw-ok) !important; box-shadow: 0 0 0 0.2em rgba(46, 139, 69, 0.2) !important; }
.dw-input--invalid { border-color: var(--dw-danger) !important; box-shadow: 0 0 0 0.2em rgba(200, 64, 47, 0.2) !important; }
.dw-pin { display: flex; gap: 0.45em; }
.dw-input--pin {
    width: 2em; height: 2.3em; padding: 0; text-align: center; font-size: 1.15em; font-weight: 500;
    font-variant-numeric: tabular-nums; border-radius: 0.45em;
}
.dw-field-label { margin: 0; font-size: 0.75em; font-weight: 500; color: var(--dw-muted); text-transform: uppercase; letter-spacing: 0.03em; }

.dw-switch {
    display: flex; align-items: center; justify-content: space-between; gap: 1em; position: relative;
    min-height: 2.7em; padding: 0.45em 0; cursor: pointer; user-select: none;
}
.dw-switch__texts { min-width: 0; }
.dw-switch__label { margin: 0; font-size: 0.92em; }
.dw-switch__description { margin: 0.1em 0 0; font-size: 0.78em; color: var(--dw-muted); }
.dw-switch__track {
    width: 2.2em; height: 1.3em; border-radius: 1em; background: rgba(43, 36, 24, 0.18); position: relative; flex-shrink: 0;
    transition: background 200ms ease;
}
.dw-switch__track::after {
    content: ""; position: absolute; top: 0.1em; left: 0.1em; width: 1.1em; height: 1.1em; border-radius: 50%;
    background: #f4ecdb; box-shadow: 0 0.06em 0.2em rgba(60, 40, 10, 0.3);
    transition: transform 250ms var(--dw-ease);
}
.dw-switch[aria-checked="true"] .dw-switch__track { background: var(--dw-accent-fill); }
.dw-switch[aria-checked="true"] .dw-switch__track::after { transform: translateX(0.9em); }
.dw-switch[aria-disabled="true"] { cursor: not-allowed; }
.dw-switch[aria-disabled="true"] .dw-switch__track, .dw-switch[aria-disabled="true"] .dw-switch__texts { opacity: 0.62; }

.dw-seg { display: flex; flex-wrap: wrap; gap: 0.1em; padding: 0.12em; border-radius: 0.5em; background: var(--dw-fill); }
.dw-seg__opt {
    flex: 1 1 auto; padding: 0.3em 0.85em; border: none; border-radius: 0.4em; background: transparent;
    color: var(--dw-text); font: inherit; font-size: 0.84em; cursor: pointer; white-space: nowrap;
    transition: background 150ms ease;
}
.dw-seg__opt[aria-checked="true"] { background: var(--dw-field); color: var(--dw-accent-2); font-weight: 600; box-shadow: inset 0 0 0 1px var(--dw-hairline), 0 0.06em 0.2em rgba(120, 90, 30, 0.15); }
.dw-seg__opt:hover:not(:disabled):not([aria-checked="true"]) { background: var(--dw-hover); }
.dw-seg__opt:disabled { opacity: 0.45; cursor: not-allowed; }
.dw-seg__opt[aria-checked="true"]:disabled { opacity: 0.75; }

select.dw-input { cursor: pointer; }
select.dw-input option { background: #efe6d2; color: var(--dw-text); }
select.dw-popup {
    width: auto; min-width: 10em; padding: 0.32em 2em 0.32em 0.75em; border-radius: 0.45em; border: 1px solid var(--dw-hairline);
    font-size: 0.86em; background-color: var(--dw-field); box-shadow: none;
    appearance: none; -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 14'%3E%3Cpath d='M2 5l3-3 3 3M2 9l3 3 3-3' fill='none' stroke='%239c7621' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 0.65em center; background-size: 0.55em auto;
}
select.dw-popup:hover:not(:disabled) { border-color: var(--dw-accent-fill); }

.dw-chip { display: inline-flex; align-items: center; gap: 0.3em; white-space: nowrap; font-size: 0.78em; color: var(--dw-muted); }
.dw-chip svg { width: 0.95em; height: 0.95em; }
.dw-chip--ok { color: var(--dw-ok); }
.dw-chip--info { color: var(--dw-info-text); }
.dw-chip--warn { color: #8a4a00; }
.dw-chip--danger { color: var(--dw-danger-text); }
.dw-chip--accent { color: var(--dw-accent-2); }
.dw-empty { padding: 1.6em 1em; text-align: center; color: var(--dw-muted); font-size: 0.9em; }

.dw-section__body > .dw-event-log { margin: 0 !important; }
.dw-event-log { display: flex; flex-direction: column; }
.dw-event-log__row { display: grid; grid-template-columns: 11.5em minmax(0, 1fr); gap: 1em; padding: 0.6em 0; font-size: 0.85em; }
.dw-event-log__row + .dw-event-log__row { border-top: 1px solid var(--dw-line); }
.dw-event-log__row--warning { color: var(--dw-danger-text); }
.dw-event-log__time { color: var(--dw-muted); font-variant-numeric: tabular-nums; }

.dw-members { display: flex; flex-direction: column; gap: 0.6em; }
.dw-members__chips {
    display: flex; flex-wrap: wrap; align-content: flex-start; gap: 0.4em; min-height: 3.2em; max-height: 11em; overflow-y: auto;
    padding: 0.55em; border-radius: 0.65em; background: var(--dw-fill-2);
}
.dw-members__chip {
    display: inline-flex; align-items: center; gap: 0.3em; padding: 0.28em 0.4em 0.28em 0.75em; border-radius: 1em;
    background: var(--dw-fill); font-size: 0.85em; font-variant-numeric: tabular-nums;
}
.dw-members__remove {
    width: 1.3em; height: 1.3em; border-radius: 50%; border: none; background: rgba(43, 36, 24, 0.08); color: var(--dw-muted);
    cursor: pointer; font: inherit; font-weight: 700; padding: 0; line-height: 1; display: inline-flex; align-items: center; justify-content: center;
}
.dw-members__remove:hover { background: var(--dw-danger); color: #fff; }
.dw-members__empty { color: var(--dw-dim); font-size: 0.85em; padding: 0.2em; }

/* Fills the height: the list scrolls in its card, Apply stays visible. */
.dw-main--fill { overflow: hidden; }
.dw-sync { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 21em; gap: 1.2em; }
.dw-sync__side { display: flex; flex-direction: column; gap: 1em; min-height: 0; }
.dw-sync__zones { flex: 1; min-height: 0; }
.dw-sync__zones > .dw-section__body { flex: 1; min-height: 0; }
.dw-sync__list { flex: 1; min-height: 4em; overflow-y: auto; display: flex; flex-direction: column; margin: 0 -0.85em !important; }
.dw-sync__list > * { flex-shrink: 0; }
.dw-zone-row {
    display: flex; align-items: center; gap: 0.75em; width: 100%; padding: 0.55em 0.85em; position: relative;
    background: transparent; border: none; color: var(--dw-text); font: inherit; font-size: 0.9em;
    text-align: left; cursor: pointer; transition: background 120ms ease;
}
.dw-zone-row + .dw-zone-row::before {
    content: ""; position: absolute; top: 0; left: 2.9em; right: 0; height: 1px; background: var(--dw-line);
}
.dw-zone-row:hover:not(:disabled), .dw-zone-row--hover { background: rgba(180, 138, 44, 0.12); }
.dw-zone-row:active:not(:disabled) { background: var(--dw-hover); }
.dw-zone-row__tick {
    width: 1.3em; height: 1.3em; border-radius: 50%; border: 1.5px solid var(--dw-line-strong); flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; color: var(--dw-accent-ink);
    transition: background 150ms ease, border-color 150ms ease;
}
.dw-zone-row__tick svg { width: 0.7em; height: 0.7em; opacity: 0; transform: scale(0.6); transition: opacity 150ms ease, transform 200ms var(--dw-ease); }
.dw-zone-row__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-zone-row--selected { background: rgba(216, 178, 96, 0.14); }
.dw-zone-row--selected:hover:not(:disabled) { background: rgba(216, 178, 96, 0.26); }
.dw-zone-row--selected .dw-zone-row__tick { background: var(--dw-accent-fill); border-color: var(--dw-accent-fill); }
.dw-zone-row--selected .dw-zone-row__tick svg { opacity: 1; transform: none; }
.dw-zone-row:disabled { opacity: 0.6; cursor: not-allowed; }

.dw-stage { pointer-events: none; border: 1px solid var(--dw-hairline); border-radius: 1.2em; z-index: 11; }
.dw-zone {
    position: fixed; z-index: 12; padding: 0; border: 2px dashed rgba(235, 187, 106, 0.85); border-radius: 0.35em;
    background: rgba(216, 178, 96, 0.14); cursor: pointer; transition: background 120ms ease, box-shadow 120ms ease, border-color 120ms ease;
}
.dw-zone:hover, .dw-zone--hover { background: rgba(235, 187, 106, 0.3); }
.dw-zone--synced { border: 2px solid var(--dw-info); background: rgba(10, 132, 255, 0.2); }
.dw-zone--limited {
    border: 2px solid rgba(255, 69, 58, 0.85); cursor: not-allowed;
    background: repeating-linear-gradient(45deg, rgba(255, 69, 58, 0.3) 0 0.35em, rgba(255, 69, 58, 0.06) 0.35em 0.7em);
}
.dw-zone--selected {
    border: 3px solid #ffd58a; background: rgba(255, 213, 138, 0.45);
    box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.45), 0 0 1.1em rgba(255, 213, 138, 0.6);
}
.dw-zone--current { outline: 2px dotted #8a6a24; outline-offset: 3px; }
.dw-legend { display: flex; flex-wrap: wrap; gap: 0.5em 1em; }
.dw-sync__zones .dw-legend { margin-top: 0 !important; padding-top: 0.65em; border-top: 1px solid var(--dw-line); }
.dw-legend__item { display: flex; align-items: center; gap: 0.45em; font-size: 0.78em; color: var(--dw-muted); }
.dw-legend__swatch { width: 1.1em; height: 1.1em; position: static; cursor: default; flex-shrink: 0; border: 1px solid var(--dw-line-strong); border-radius: 0.25em; }
.dw-legend .dw-tick { width: 1.1em; height: 1.1em; cursor: default; }

.dw-toasts { position: fixed; top: 1vh; right: 1vw; display: flex; flex-direction: column; gap: 0.5em; z-index: 100001; width: min(380px, 80vw); }
.dw-toast {
    display: flex; gap: 0.65em; align-items: flex-start; padding: 0.8em 1em; border-radius: 16px; cursor: pointer;
    background: rgba(232, 221, 197, 0.96); color: var(--dw-text);
    -webkit-backdrop-filter: blur(24px) saturate(180%); backdrop-filter: blur(24px) saturate(180%);
    box-shadow: 0 10px 30px rgba(60, 40, 10, 0.25); border: 1px solid var(--dw-hairline);
    font-family: var(--dw-ui-font); font-size: 15px; -webkit-font-smoothing: antialiased;
    animation: dw-toast-in 380ms var(--dw-ease);
}
/* Over the armoire the toast is opaque enough: a blur would be recomputed each frame the mirror repaints. */
body:has(.dw-armoire) .dw-toast { background: #e8ddc5; -webkit-backdrop-filter: none; backdrop-filter: none; }
.dw-toast::before { content: ""; width: 0.55em; height: 0.55em; margin-top: 0.42em; border-radius: 50%; flex-shrink: 0; background: var(--dw-accent); }
.dw-toast--success::before { background: var(--dw-ok); }
.dw-toast--error::before { background: var(--dw-danger); }
.dw-toast--warning::before { background: var(--dw-warn); }
.dw-toast:has(.dw-toast__spinner)::before { display: none; }
.dw-toast__title { font-weight: 600; margin: 0 0 0.15em; }
.dw-toast__message { margin: 0; overflow-wrap: anywhere; color: rgba(15, 11, 6, 0.9); }
.dw-toast__spinner {
    width: 1.1em; height: 1.1em; flex-shrink: 0; margin-top: 0.15em; border-radius: 50%;
    border: 2.5px solid rgba(180, 138, 44, 0.2); border-top-color: var(--dw-accent); animation: dw-spin 800ms linear infinite;
}

.dw-modal-overlay {
    position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 20px;
    background: rgba(8, 6, 3, 0.55); font-family: var(--dw-ui-font); color: #2b2418; -webkit-font-smoothing: antialiased;
    animation: dw-fade-in 200ms ease-out;
}
.dw-modal {
    --dw-modal-gold: var(--dw-accent-fill);
    position: relative; width: 100%; max-width: 560px; overflow: hidden; border-radius: 16px; outline: none;
    background: #e8ddc5; color: #2b2418; border: 1px solid var(--dw-hairline);
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.55);
    animation: dw-modal-in 320ms var(--dw-ease);
}
/* Over the outfit list, leaving the preview on the right visible and undimmed. */
.dw-modal-overlay--beside { background: rgba(8, 6, 3, 0.2); justify-content: flex-start; padding-left: 17vw; }
.dw-modal-overlay--beside .dw-modal { max-width: min(560px, 50vw); }
.dw-modal__frame, .dw-modal__frame::after { position: absolute; pointer-events: none; }
.dw-modal__frame { inset: 10px; }
.dw-modal__frame::after { content: ""; inset: 6px; opacity: 0.55; }
.dw-modal__frame, .dw-modal__frame::after {
    --len: 56px;
    background:
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) left top / var(--len) 1.5px,
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) left top / 1.5px var(--len),
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) right top / var(--len) 1.5px,
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) right top / 1.5px var(--len),
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) left bottom / var(--len) 1.5px,
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) left bottom / 1.5px var(--len),
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) right bottom / var(--len) 1.5px,
        linear-gradient(var(--dw-modal-gold), var(--dw-modal-gold)) right bottom / 1.5px var(--len);
    background-repeat: no-repeat;
}
.dw-modal__frame::after { --len: 36px; }
.dw-modal__head { position: relative; display: flex; align-items: center; gap: 12px; padding: 28px 36px 6px; }
.dw-modal__title { font-family: var(--dw-display-font); font-size: 26px; font-weight: 600; letter-spacing: 0.01em; color: var(--dw-accent); line-height: 1.15; }
.dw-modal__mark { width: 44px; height: 44px; object-fit: contain; flex-shrink: 0; }
.dw-modal__close { margin-left: auto; flex-shrink: 0; align-self: flex-start; }
.dw-modal__body {
    position: relative; display: flex; flex-direction: column; gap: 12px; max-height: 65vh; overflow-y: auto;
    margin-right: 18px; padding: 10px 8px 22px 36px; font-size: 16px; line-height: 1.55; color: #0f0b06;
}
.dw-modal__body p { margin: 0; }
.dw-modal__body h3 { font-family: var(--dw-display-font); font-size: 18px; font-weight: 600; color: var(--dw-accent); }
.dw-modal__body::-webkit-scrollbar { width: 10px; }
.dw-modal__body::-webkit-scrollbar-button { display: none; height: 0; }
.dw-modal__body::-webkit-scrollbar-track {
    margin: 6px 0; border-radius: 10px; border: 4px solid transparent; background-clip: padding-box;
    background-color: rgba(180, 138, 44, 0.14);
}
.dw-modal__body::-webkit-scrollbar-thumb {
    border-radius: 10px; border: 3px solid transparent; background-clip: padding-box;
    background-color: var(--dw-modal-gold); min-height: 40px;
}
.dw-modal__body::-webkit-scrollbar-thumb:hover { background-color: var(--dw-accent-hover); border-width: 2px; }
@supports not selector(::-webkit-scrollbar) {
    .dw-modal__body { scrollbar-width: thin; scrollbar-color: var(--dw-modal-gold) transparent; }
}
.dw-modal__warning { font-weight: 600; color: #a8321f; background: rgba(168, 50, 31, 0.08); border-radius: 10px; padding: 12px 14px; }
.dw-modal__foot { position: relative; display: flex; justify-content: flex-end; gap: 12px; padding: 4px 36px 30px; }
.dw-modal__foot--wide > .dw-button { flex: 1; justify-content: center; }
.dw-modal .dw-button {
    font-size: 16px; font-weight: 600; padding: 9px 22px; border-radius: 8px; gap: 0.5em;
    background: transparent; color: var(--dw-accent-2); border: 1.5px solid var(--dw-modal-gold); box-shadow: none;
    transition: background 150ms ease, border-color 150ms ease, color 150ms ease;
}
.dw-modal .dw-button:hover { background: var(--dw-hover); }
.dw-modal .dw-button:active { background: var(--dw-press); filter: none; }
.dw-modal .dw-button--primary { background: var(--dw-modal-gold); color: #fff; }
.dw-modal .dw-button--primary:hover { background: var(--dw-accent-hover); border-color: var(--dw-accent-hover); }
.dw-modal .dw-button--primary:active { background: #8c6b24; border-color: #8c6b24; }
.dw-modal .dw-button svg { width: 0.95em; height: 0.95em; }
.dw-modal .dw-button--danger-solid { background: var(--dw-danger); border-color: var(--dw-danger); color: #fff; }
.dw-modal .dw-button--danger-solid:hover { background: var(--dw-danger-text); border-color: var(--dw-danger-text); }
.dw-modal .dw-input { font-size: 16px; background: var(--dw-field); color: #2b2418; border: 1px solid var(--dw-hairline); color-scheme: light; }
.dw-modal .dw-input:hover:not(:disabled):not(:focus) { background: var(--dw-field); border-color: var(--dw-modal-gold); }
.dw-modal .dw-input::placeholder { color: rgba(15, 11, 6, 0.55); }
.dw-modal :focus-visible { outline-color: var(--dw-modal-gold); }

.dw-local { background: rgba(216, 178, 96, 0.12); border-radius: 0.5em; padding: 0.3em 0.6em; margin: 0.2em 0; }
.dw-local__action { display: inline-flex; margin: 0.3em 0.4em 0 0; padding: 0.25em 0.85em; font-size: 0.9em; border-radius: 1em; }

.dw-iconbtn--small { width: 1.6em; height: 1.6em; background: transparent; }
.dw-iconbtn--small:disabled { opacity: 0.35; cursor: default; }
.dw-iconbtn--small:disabled:hover { background: transparent; color: var(--dw-muted); }
.dw-iconbtn--danger:hover { background: var(--dw-danger); color: #fff; }

.dw-wardrobe { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 24em; gap: 1.2em; }
.dw-wardrobe__side { display: flex; flex-direction: column; gap: 0.7em; min-height: 0; }
/* Above the list, so its tooltips show over it. */
.dw-toolbar { display: flex; align-items: center; gap: 0.5em; position: relative; z-index: 20; }
.dw-toolbar__search { flex: 1; min-width: 6em; }
.dw-wardrobe__list { flex: 1; min-height: 0; }
.dw-wardrobe__list > .dw-section__body { flex: 1; min-height: 0; padding: 0; overflow: hidden; }
.dw-wardrobe__list > .dw-section__body > * { margin: 0 !important; }
.dw-list-head { display: flex; align-items: baseline; gap: 0.6em; padding: 0.55em 0.85em; border-bottom: 1px solid var(--dw-line); }
.dw-list-head__title { flex: 1; font-family: var(--dw-display-font); font-weight: 600; color: var(--dw-accent-2); }
.dw-list-head__count { font-size: 0.78em; color: var(--dw-dim); font-variant-numeric: tabular-nums; }
.dw-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; }
.dw-list > * { flex-shrink: 0; }
.dw-list-row {
    display: flex; align-items: center; gap: 0.6em; width: 100%; padding: 0.45em 0.85em; position: relative;
    background: transparent; border: none; color: var(--dw-text); font: inherit; font-size: 0.9em; text-align: left; cursor: pointer;
}
.dw-list-row + .dw-list-row { border-top: 1px solid var(--dw-line); }
.dw-list-row { transition: background 120ms ease; }
.dw-list-row:hover { background: rgba(180, 138, 44, 0.12); }
.dw-list-row--focused, .dw-list-row--focused:hover { background: rgba(216, 178, 96, 0.3); box-shadow: inset 0.2em 0 0 var(--dw-accent-fill); }
.dw-list-row--folder { color: var(--dw-accent-2); font-weight: 500; }
.dw-list-row--folder svg { width: 0.95em; height: 0.95em; }
.dw-list-row__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-list-row__meta { font-size: 0.8em; color: var(--dw-dim); }
.dw-list-row__actions { display: flex; gap: 0.15em; opacity: 0; transition: opacity 120ms ease; }
.dw-list-row:hover .dw-list-row__actions, .dw-list-row:focus-within .dw-list-row__actions, .dw-list-row__actions--shown { opacity: 1; }
.dw-tick {
    width: 1.25em; height: 1.25em; border-radius: 50%; border: 1.5px solid var(--dw-line-strong); flex-shrink: 0; padding: 0;
    display: inline-flex; align-items: center; justify-content: center; background: transparent; color: var(--dw-accent-ink); cursor: pointer;
}
.dw-tick svg { width: 0.65em; height: 0.65em; opacity: 0; }
/* A checkbox, not a radio: it ticks several outfits, the row click shows one. */
.dw-list-row .dw-tick { border-radius: 0.3em; }
.dw-list-row--focused .dw-list-row__name { font-weight: 600; }
.dw-tick:hover { border-color: var(--dw-accent-fill); background: var(--dw-hover); }
/* In "Choose items", ticked = comes from the outfit; an emptied slot ticks in red. */
.dw-list-row--selected .dw-tick, .dw-slot--apply .dw-tick { background: var(--dw-accent-fill); border-color: var(--dw-accent-fill); }
.dw-slot--remove .dw-tick { background: var(--dw-danger); border-color: var(--dw-danger); color: #fff; }
.dw-list-row--selected .dw-tick svg, .dw-slot--apply .dw-tick svg, .dw-slot--remove .dw-tick svg { opacity: 1; }
.dw-check {
    appearance: none; -webkit-appearance: none; margin: 0; width: 1.2em; height: 1.2em; flex-shrink: 0; cursor: pointer;
    border: 1.5px solid var(--dw-line-strong); border-radius: 0.3em; background: var(--dw-field) center / 80% no-repeat;
}
.dw-check:checked, .dw-check:indeterminate { background-color: var(--dw-accent-fill); border-color: var(--dw-accent-fill); }
.dw-check:checked { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-6.5' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.dw-check:indeterminate { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 8h8' stroke='%23fff' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E"); }
.dw-check:hover:not(:checked):not(:indeterminate) { border-color: var(--dw-accent-fill); background-color: #f6efe0; }
.dw-check:focus-visible { outline: none; box-shadow: 0 0 0 0.2em rgba(201, 162, 74, 0.35); }
.dw-bulk { display: flex; align-items: center; gap: 0.5em; padding: 0.45em 0.85em; background: var(--dw-card-2); border: 1px solid var(--dw-hairline); border-radius: 0.65em; }
.dw-bulk[hidden] { display: none; }
.dw-bulk__count { flex: 1; font-size: 0.85em; font-weight: 600; color: var(--dw-accent-2); }
.dw-bulk .dw-popup { width: auto; }
.dw-focus > .dw-section__body { gap: 0.55em; padding: 0.7em 0.85em; }
.dw-focus > .dw-section__body > * { margin: 0 !important; }
.dw-focus__head { display: flex; align-items: baseline; gap: 0.6em; min-width: 0; }
.dw-focus__name { margin: 0; flex: 1; min-width: 0; font-family: var(--dw-display-font); font-weight: 600; font-size: 1.05em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-focus__folder { margin: 0; font-size: 0.78em; color: var(--dw-dim); }
.dw-focus__hint, .dw-focus__note { margin: 0; font-size: 0.8em; color: var(--dw-muted); }
.dw-focus__actions { display: flex; flex-wrap: wrap; gap: 0.45em; }
.dw-focus__actions .dw-button:disabled { opacity: 0.5; cursor: not-allowed; }
.dw-focus__padlock { display: flex; align-items: center; gap: 0.5em; color: var(--dw-accent-2); }
.dw-focus__padlock .dw-popup { flex: 1; }
.dw-wardrobe > .dw-stage { min-height: 0; }

.dw-field { display: flex; flex-direction: column; gap: 0.35em; margin: 0.6em 0; }
.dw-field__controls { display: flex; align-items: center; gap: 0.5em; flex-wrap: wrap; }
.dw-field__controls .dw-input { flex: 1; min-width: 5em; }

.dw-slots { display: flex; flex-direction: column; gap: 0.8em; height: min(50vh, 26em); overflow-y: auto; }
/* No shrinking: with overflow hidden it would be cut to the box height and .dw-slots would have nothing to scroll. */
.dw-slots__section { display: flex; flex-direction: column; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 0.6em; overflow: hidden; }
.dw-slots__section[hidden] { display: none; }
.dw-slots__detail { display: flex; flex-direction: column; gap: 0.5em; }
/* Opaque, with a ring of modal colour: rows scrolling under the header disappear cleanly, the way back stays in view. */
.dw-slots__bar {
    position: sticky; top: 0; z-index: 1; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 0.6em;
    background: linear-gradient(var(--dw-fill), var(--dw-fill)), #e8ddc5; box-shadow: 0 0 0 0.45em #e8ddc5;
}
.dw-slots::-webkit-scrollbar { width: 10px; }
.dw-slots::-webkit-scrollbar-button { display: none; height: 0; }
.dw-slots::-webkit-scrollbar-track { border-radius: 10px; border: 3px solid transparent; background-clip: padding-box; background-color: rgba(180, 138, 44, 0.14); }
.dw-slots::-webkit-scrollbar-thumb { border-radius: 10px; border: 3px solid transparent; background-clip: padding-box; background-color: var(--dw-modal-gold); min-height: 40px; }
.dw-toolbar__danger { color: var(--dw-danger-text); }
.dw-button.dw-toolbar__danger:hover { background: var(--dw-danger-hover); }
.dw-slots__head { display: flex; align-items: center; gap: 0.6em; padding: 0.45em 0.8em; background: var(--dw-card-2); }
.dw-slots__title { flex: 1; font-weight: 600; color: var(--dw-accent-2); }
.dw-slots__count { font-size: 0.8em; color: var(--dw-dim); }
.dw-slot {
    display: flex; align-items: center; gap: 0.6em; width: 100%; padding: 0.4em 0.8em; border: none; border-top: 1px solid var(--dw-line);
    background: transparent; font: inherit; font-size: 0.9em; text-align: left; color: var(--dw-text); cursor: pointer;
}
.dw-slot__name { flex: 1; min-width: 0; }
.dw-slot__item { color: var(--dw-muted); font-size: 0.85em; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-slot--apply { background: rgba(216, 178, 96, 0.16); }
.dw-slot--remove { background: rgba(200, 64, 47, 0.08); }
.dw-slot--remove .dw-slot__item { text-decoration: line-through; }
.dw-slot--fixed { opacity: 0.55; cursor: default; }
.dw-slot[aria-pressed] .dw-tick { border-radius: 0.3em; }
.dw-slots__overview { display: flex; flex-direction: column; gap: 0.6em; }
.dw-cats__quick { display: flex; gap: 0.5em; flex-wrap: wrap; }
.dw-cats__quick > .dw-button { flex: 1; }
.dw-cats { display: flex; flex-direction: column; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 0.6em; overflow: hidden; }
.dw-cat { display: flex; align-items: center; gap: 0.6em; min-height: 2.3em; padding: 0.15em 0.4em 0.15em 0.8em; border-top: 1px solid var(--dw-line); }
.dw-cat:first-child { border-top: none; }
.dw-cat__label { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.6em; cursor: pointer; font-weight: 600; color: var(--dw-accent-2); }
.dw-cat__summary { font-size: 0.8em; color: var(--dw-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
/* A text link, not eight framed buttons stacked in a column. */
.dw-modal .dw-cat__more { font-size: 0.85em; padding: 0.25em 0.5em; border-color: transparent; background: none; box-shadow: none; color: var(--dw-accent-2); }
.dw-modal .dw-cat__more::after { content: "›"; margin-left: 0.35em; font-size: 1.2em; line-height: 0.8; color: var(--dw-dim); }
.dw-modal .dw-cat__more:hover { background: var(--dw-hover); }
.dw-cat--off .dw-cat__label { color: var(--dw-dim); font-weight: 500; cursor: default; }
.dw-cat--off .dw-cat__more { visibility: hidden; }
/* A tint on top of the row's own state colour. */
.dw-slot:not(.dw-slot--fixed):hover { background-image: linear-gradient(rgba(180, 138, 44, 0.14), rgba(180, 138, 44, 0.14)); }
.dw-help { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 0.45em; text-align: left; }

.dw-studio[hidden] { display: none; }
.dw-studio__bar {
    display: flex; align-items: center; gap: 0.8em; padding: 0.5em 0.9em;
    background: var(--dw-card); border: 1px solid var(--dw-hairline); border-radius: 0.65em;
}
.dw-studio__texts { flex: 1; min-width: 0; }
.dw-studio__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.15em; font-weight: 600; color: var(--dw-accent); line-height: 1.15; }
.dw-studio__subtitle, .dw-studio__zone { margin: 0; font-size: 0.8em; color: var(--dw-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-studio__tools { display: flex; gap: 0.3em; }
.dw-studio__tool { width: 2.1em; height: 2.1em; }
.dw-studio__back { width: 2.1em; height: 2.1em; margin-left: 0.4em; }
.dw-studio__actions {
    display: flex; flex-direction: column; gap: 0.55em; padding: 0.8em;
    background: var(--dw-card); border: 1px solid var(--dw-hairline); border-radius: 0.65em;
}
.dw-studio__actions .dw-button { justify-content: flex-start; }
.dw-studio__spacer { flex: 1; }
#dw-studio-grid.dialog-root {
    display: block; padding: 0.6em; z-index: 10;
    background: var(--dw-card); border: 1px solid var(--dw-hairline); border-radius: 0.65em;
}
#dw-studio-grid .dialog-grid { width: 100%; height: 100%; }
/* BC's item buttons in the parchment theme; !important beats the game's own colours. States: worn (aria-checked), crafted (data-craft), blocked (aria-disabled). */
#dw-studio-grid .dialog-grid { gap: 0.6em; padding: 0.15em 0.4em 0.15em 0.15em; scrollbar-width: thin; scrollbar-color: rgba(180, 138, 44, 0.5) transparent; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar { width: 0.55em; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-thumb { background: rgba(180, 138, 44, 0.5); border-radius: 1em; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-thumb:hover { background: var(--dw-accent-fill); }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-track { background: rgba(180, 138, 44, 0.1); border-radius: 1em; }
#dw-studio-grid .dialog-grid-button {
    background: var(--dw-field) !important; color: var(--dw-text) !important;
    border: 1px solid var(--dw-hairline) !important; border-radius: 0.6em !important; overflow: hidden;
    box-shadow: 0 0.08em 0.3em rgba(120, 90, 30, 0.12); font-family: var(--dw-ui-font);
    transition: background 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}
#dw-studio-grid .dialog-grid-button[data-craft] { background: #f2e4bf !important; }
#dw-studio-grid .dialog-grid-button:hover:not(:disabled):not([aria-disabled="true"]) {
    background: #f0dcaa !important; border-color: var(--dw-accent-fill) !important; box-shadow: 0 0.15em 0.5em rgba(120, 90, 30, 0.22);
}
#dw-studio-grid .dialog-grid-button[aria-checked="true"] {
    background: #e8cf8e !important; border-color: var(--dw-accent) !important;
    box-shadow: inset 0 0 0 0.15em var(--dw-accent-fill), 0 0.15em 0.5em rgba(120, 90, 30, 0.25);
}
#dw-studio-grid .dialog-grid-button:is(:disabled, [aria-disabled="true"]) { opacity: 0.55; filter: grayscale(0.7); }
#dw-studio-grid .dialog-grid-button .button-label { color: var(--dw-text) !important; font-family: var(--dw-ui-font); font-weight: 500; line-height: 1.15; }
#dw-studio-grid .dialog-grid-button[aria-checked="true"] .button-label { color: var(--dw-accent-2) !important; font-weight: 700; }
#dw-studio-grid .button-tooltip {
    background: rgba(43, 36, 24, 0.95) !important; color: #fbf7ee !important; border: none !important;
    border-radius: 0.5em; font-family: var(--dw-ui-font); box-shadow: 0 0.3em 1em rgba(0, 0, 0, 0.35);
}

@keyframes dw-toast-in { from { opacity: 0; transform: translateY(-12px) scale(0.97); } to { opacity: 1; transform: none; } }
@keyframes dw-modal-in { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: none; } }
@keyframes dw-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes dw-spin { to { transform: rotate(360deg); } }
@keyframes dw-pulse { 50% { outline-color: rgba(138, 106, 36, 0.25); } }
.dw-zone--current { animation: dw-pulse 1.2s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
    .dw-toast, .dw-modal { animation: dw-fade-in 200ms ease-out; }
    .dw-toast__spinner { animation-duration: 2400ms; }
    .dw-zone--current { animation: none; }
    .dw-switch__track::after { transition: none; }
    .dw-button:active, .dw-iconbtn:active, .dw-nav__item:active, .dw-seg__opt:active { transform: none; }
}
/* Short screens (phones in landscape): dialogs fit the height, smaller type, the body scrolls. Inputs stay 16px (iOS zooms below). */
@media (max-height: 560px) {
    .dw-modal-overlay { padding: 8px; }
    .dw-modal-overlay--beside { padding-left: 12vw; }
    .dw-modal-overlay--beside .dw-modal { max-width: min(560px, 60vw); }
    .dw-modal { display: flex; flex-direction: column; max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); border-radius: 12px; }
    .dw-modal__frame { inset: 5px; }
    .dw-modal__frame, .dw-modal__frame::after { --len: 26px; }
    .dw-modal__frame::after { --len: 16px; inset: 4px; }
    .dw-modal__head { flex-shrink: 0; gap: 8px; padding: 12px 20px 2px; }
    .dw-modal__title { font-size: 18px; }
    .dw-modal__mark { width: 28px; height: 28px; }
    .dw-modal__body { flex: 1 1 auto; min-height: 0; max-height: none; gap: 8px; margin-right: 8px; padding: 4px 6px 8px 20px; font-size: 13px; line-height: 1.4; }
    .dw-modal__body h3 { font-size: 15px; }
    .dw-modal__foot { flex-shrink: 0; gap: 8px; padding: 4px 20px 12px; }
    .dw-modal .dw-button { font-size: 13px; padding: 7px 14px; }
    .dw-slots { height: auto; overflow: visible; gap: 0.5em; }
    .dw-cat { min-height: 2.6em; }
    .dw-legend__item { font-size: 0.85em; }
}
@media (prefers-reduced-transparency: reduce) {
    .dw-toast { background: #e8ddc5; -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-contrast: more) {
    :root { --dw-hairline: #9c7621; --dw-line: rgba(156, 118, 33, 0.6); --dw-muted: rgba(43, 36, 24, 0.85); }
    .dw-seg { border: 1px solid #9c7621; }
}
`;

export function ensureStyles(fontFamily?: string): void {
    if (fontFamily) document.documentElement.style.setProperty("--dw-font", fontFamily);
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.append(style);
}
