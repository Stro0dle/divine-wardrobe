export const MODAL_CSS = `
.dw-modal-overlay {
    position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 20px;
    background: rgba(20, 21, 32, 0.6); font-family: var(--dw-ui-font); color: var(--dw-text); -webkit-font-smoothing: antialiased;
    animation: dw-fade-in 200ms ease-out;
}
.dw-modal {
    position: relative; width: 100%; max-width: 560px; overflow: hidden; border-radius: 28px; outline: none;
    background: var(--dw-card); color: var(--dw-text);
    box-shadow: 0 0 0 3px #fff, 0 9px 0 3px var(--dw-accent), 0 30px 60px rgba(0, 0, 0, 0.45);
    animation: dw-modal-in 320ms var(--dw-ease);
}
/* Over the outfit list, leaving the preview on the right visible and undimmed. */
.dw-modal-overlay--beside { background: rgba(20, 21, 32, 0.25); justify-content: flex-start; padding-left: 17vw; }
.dw-modal-overlay--beside .dw-modal { max-width: min(560px, 50vw); }
.dw-modal__head { position: relative; display: flex; align-items: center; gap: 12px; padding: 28px 36px 6px; }
.dw-modal__title { font-family: var(--dw-display-font); font-size: 26px; font-weight: 700; color: var(--dw-text); line-height: 1.15; }
.dw-modal__mark { width: 44px; height: 44px; object-fit: contain; flex-shrink: 0; }
.dw-modal__close { margin-left: auto; flex-shrink: 0; align-self: flex-start; }
.dw-modal__body {
    position: relative; display: flex; flex-direction: column; gap: 12px; max-height: 65vh; overflow-y: auto;
    margin-right: 18px; padding: 10px 8px 22px 36px; font-size: 16px; line-height: 1.55; color: var(--dw-muted);
}
.dw-modal__body p { margin: 0; }
.dw-modal__body h3 { font-family: var(--dw-display-font); font-size: 18px; font-weight: 600; color: var(--dw-accent); }
.dw-modal__body::-webkit-scrollbar { width: 10px; }
.dw-modal__body::-webkit-scrollbar-button { display: none; height: 0; }
.dw-modal__body::-webkit-scrollbar-track {
    margin: 6px 0; border-radius: 10px; border: 4px solid transparent; background-clip: padding-box;
    background-color: rgba(198, 208, 245, 0.1);
}
.dw-modal__body::-webkit-scrollbar-thumb {
    border-radius: 10px; border: 3px solid transparent; background-clip: padding-box;
    background-color: var(--dw-accent-fill); min-height: 40px;
}
.dw-modal__body::-webkit-scrollbar-thumb:hover { background-color: var(--dw-accent-hover); border-width: 2px; }
@supports not selector(::-webkit-scrollbar) {
    .dw-modal__body { scrollbar-width: thin; scrollbar-color: var(--dw-accent-fill) transparent; }
}
.dw-modal__warning { font-weight: 600; color: var(--dw-danger-text); background: var(--dw-danger-hover); border-radius: 16px; padding: 12px 14px; }
.dw-modal__foot { position: relative; display: flex; justify-content: flex-end; gap: 12px; padding: 4px 36px 32px; }
.dw-modal__foot--wide > .dw-button { flex: 1; justify-content: center; }
.dw-modal .dw-button {
    font-size: 16px; font-weight: 600; padding: 9px 22px; border-radius: 24px; gap: 0.5em;
    background: transparent; color: var(--dw-accent-fill); border: 2px solid var(--dw-accent-fill); box-shadow: none;
    transition: background 120ms ease, transform 120ms ease, box-shadow 120ms ease;
}
.dw-modal .dw-button:hover { background: var(--dw-hover); }
.dw-modal .dw-button:active { background: var(--dw-press); filter: none; }
.dw-modal .dw-button--primary { background: var(--dw-accent-fill); color: var(--dw-accent-ink); border-color: #fff; box-shadow: 0 5px 0 var(--dw-accent); }
.dw-modal .dw-button--primary:hover { background: var(--dw-accent-hover); }
.dw-modal .dw-button--primary:active { background: var(--dw-accent-hover); box-shadow: 0 2px 0 var(--dw-accent); }
.dw-modal .dw-button svg { width: 0.95em; height: 0.95em; }
.dw-modal .dw-button--danger-solid { background: var(--dw-danger); border-color: #fff; color: var(--dw-accent-ink); box-shadow: 0 5px 0 #a35557; }
.dw-modal .dw-button--danger-solid:active { background: var(--dw-danger-text); box-shadow: 0 2px 0 #a35557; }
.dw-modal .dw-button--danger-solid:hover { background: var(--dw-danger-text); }
.dw-modal .dw-input { font-size: 16px; background: var(--dw-field); color: var(--dw-text); border: 1px solid var(--dw-hairline); color-scheme: dark; }
.dw-modal .dw-input:hover:not(:disabled):not(:focus) { background: var(--dw-field); border-color: var(--dw-accent-fill); }
.dw-modal .dw-input::placeholder { color: var(--dw-dim); }
.dw-modal :focus-visible { outline-color: var(--dw-accent-fill); }
`;
