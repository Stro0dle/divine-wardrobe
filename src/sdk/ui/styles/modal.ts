export const MODAL_CSS = `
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
`;
