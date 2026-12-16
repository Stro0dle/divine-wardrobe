export const SYNC_CSS = `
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
`;
