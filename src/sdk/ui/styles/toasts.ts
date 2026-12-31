export const TOASTS_CSS = `
.dw-toasts { position: fixed; top: 1vh; right: 1vw; display: flex; flex-direction: column; gap: 0.9em; z-index: 100001; width: min(380px, 80vw); }
.dw-toast {
    display: flex; gap: 0.65em; align-items: flex-start; padding: 0.8em 1em; border-radius: 20px; cursor: pointer;
    --dw-toast: var(--dw-accent);
    background: var(--dw-card); color: var(--dw-text);
    box-shadow: 0 0 0 2px #fff, 0 6px 0 2px var(--dw-toast), 0 14px 26px rgba(0, 0, 0, 0.3);
    font-family: var(--dw-ui-font); font-size: 15px; -webkit-font-smoothing: antialiased;
    animation: dw-toast-in 380ms var(--dw-ease);
}
.dw-toast::before { content: ""; width: 0.55em; height: 0.55em; margin-top: 0.42em; border-radius: 50%; flex-shrink: 0; background: var(--dw-toast); }
.dw-toast--success { --dw-toast: var(--dw-ok); }
.dw-toast--error { --dw-toast: var(--dw-danger); }
.dw-toast--warning { --dw-toast: var(--dw-warn); }
.dw-toast:has(.dw-toast__spinner)::before { display: none; }
.dw-toast__title { font-family: var(--dw-display-font); font-weight: 600; margin: 0 0 0.15em; }
.dw-toast__message { margin: 0; overflow-wrap: anywhere; color: var(--dw-muted); }
.dw-toast__spinner {
    width: 1.1em; height: 1.1em; flex-shrink: 0; margin-top: 0.15em; border-radius: 50%;
    border: 2.5px solid rgba(198, 208, 245, 0.2); border-top-color: var(--dw-accent); animation: dw-spin 800ms linear infinite;
}
`;
