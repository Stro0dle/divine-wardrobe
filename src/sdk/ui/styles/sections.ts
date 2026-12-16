export const SECTIONS_CSS = `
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
`;
