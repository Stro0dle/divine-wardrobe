export const CONTROLS_CSS = `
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
`;
