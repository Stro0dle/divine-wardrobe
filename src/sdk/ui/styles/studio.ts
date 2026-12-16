export const STUDIO_CSS = `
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
`;
