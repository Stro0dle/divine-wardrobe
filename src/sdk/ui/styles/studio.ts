export const STUDIO_CSS = `
.dw-studio[hidden] { display: none; }
.dw-studio__bar {
    display: flex; align-items: center; gap: 0.8em; padding: 0.5em 0.7em 0.5em 1.3em;
    background: var(--dw-card); border-radius: 2em; box-shadow: 0 0 0 0.09em var(--dw-line), 0 0.3em 0 0.09em #1c1e2a;
}
.dw-studio__texts { flex: 1; min-width: 0; }
.dw-studio__title { margin: 0; font-family: var(--dw-display-font); font-size: 1.15em; font-weight: 700; color: var(--dw-accent); line-height: 1.15; }
.dw-studio__subtitle, .dw-studio__zone { margin: 0; font-size: 0.8em; color: var(--dw-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dw-studio__tools { display: flex; gap: 0.3em; }
.dw-studio__tool { width: 2.1em; height: 2.1em; }
.dw-studio__back { width: 2.1em; height: 2.1em; margin-left: 0.4em; }
.dw-studio__actions {
    display: flex; flex-direction: column; gap: 0.7em; padding: 0.9em 0.8em;
    background: var(--dw-card); border-radius: 1.36em; box-shadow: 0 0 0 0.09em var(--dw-line), 0 0.3em 0 0.09em #1c1e2a;
}
.dw-studio__actions .dw-button { justify-content: flex-start; }
.dw-studio__spacer { flex: 1; }
#dw-studio-grid.dialog-root {
    display: block; padding: 0.55em; z-index: 10;
    background: var(--dw-card); border-radius: 0.95em; box-shadow: 0 0 0 0.06em var(--dw-line), 0 0.2em 0 0.06em #1c1e2a;
}
#dw-studio-grid .dialog-grid { width: 100%; height: 100%; }
/* BC's item buttons as light cards, so dark items stay readable; !important beats the game's own colours. States: worn (aria-checked), crafted (data-craft), blocked (aria-disabled). */
#dw-studio-grid .dialog-grid { gap: 0.6em; padding: 0.2em 0.45em 0.5em 0.2em; scrollbar-width: thin; scrollbar-color: var(--dw-line-strong) transparent; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar { width: 0.55em; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-thumb { background: var(--dw-line-strong); border-radius: 1em; }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-thumb:hover { background: var(--dw-accent-fill); }
#dw-studio-grid .dialog-grid::-webkit-scrollbar-track { background: rgba(198, 208, 245, 0.08); border-radius: 1em; }
#dw-studio-grid .dialog-grid-button {
    background: #fff !important; color: #232634 !important;
    border: none !important; border-radius: 0.9em !important; overflow: hidden;
    box-shadow: 0 0.22em 0 #7f80b8; font-family: var(--dw-ui-font);
    transition: background 120ms ease, box-shadow 120ms ease;
}
#dw-studio-grid .dialog-grid-button[data-craft] { background: #e6e6fd !important; }
#dw-studio-grid .dialog-grid-button:hover:not(:disabled):not([aria-disabled="true"]) {
    background: #d9daf9 !important;
}
#dw-studio-grid .dialog-grid-button[aria-checked="true"] {
    background: #fce7f3 !important;
    box-shadow: inset 0 0 0 0.16em var(--dw-accent), 0 0.22em 0 var(--dw-accent);
}
#dw-studio-grid .dialog-grid-button:is(:disabled, [aria-disabled="true"]) { opacity: 0.55; filter: grayscale(0.7); }
#dw-studio-grid .dialog-grid-button .button-label { color: #232634 !important; font-family: var(--dw-ui-font); font-weight: 500; line-height: 1.15; }
#dw-studio-grid .dialog-grid-button[aria-checked="true"] .button-label { color: #232634 !important; font-weight: 700; }
#dw-studio-grid .button-tooltip {
    background: #1c1e2a !important; color: #e6eafc !important; border: none !important;
    border-radius: 0.5em; font-family: var(--dw-ui-font); box-shadow: 0 0.3em 1em rgba(0, 0, 0, 0.35);
}
`;
