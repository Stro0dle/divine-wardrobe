export const TOASTS_CSS = `
.dw-toasts { position: fixed; top: 1vh; right: 1vw; display: flex; flex-direction: column; gap: 0.5em; z-index: 100001; width: min(380px, 80vw); }
.dw-toast {
    display: flex; gap: 0.65em; align-items: flex-start; padding: 0.8em 1em; border-radius: 16px; cursor: pointer;
    background: rgba(232, 221, 197, 0.96); color: var(--dw-text);
    -webkit-backdrop-filter: blur(24px) saturate(180%); backdrop-filter: blur(24px) saturate(180%);
    box-shadow: 0 10px 30px rgba(60, 40, 10, 0.25); border: 1px solid var(--dw-hairline);
    font-family: var(--dw-ui-font); font-size: 15px; -webkit-font-smoothing: antialiased;
    animation: dw-toast-in 380ms var(--dw-ease);
}
/* No blur over the armoire: it would be recomputed every frame the mirror repaints. */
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
`;
