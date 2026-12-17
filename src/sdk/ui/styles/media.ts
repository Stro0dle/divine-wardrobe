export const MEDIA_CSS = `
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
/*
 * Narrow screens (phones in portrait): no room for a dialog beside the preview (50vw left ~150px of text), so dialogs
 * take the whole width, with smaller margins and type. Inputs stay 16px (iOS zooms below).
 */
@media (max-width: 640px) {
    .dw-modal-overlay { padding: 8px; }
    .dw-modal-overlay--beside { padding-left: 8px; justify-content: center; background: rgba(8, 6, 3, 0.55); }
    .dw-modal, .dw-modal-overlay--beside .dw-modal { max-width: 100%; }
    .dw-modal { display: flex; flex-direction: column; max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); border-radius: 12px; }
    .dw-modal__frame { inset: 5px; }
    .dw-modal__frame, .dw-modal__frame::after { --len: 26px; }
    .dw-modal__frame::after { --len: 16px; inset: 4px; }
    .dw-modal__head { flex-shrink: 0; gap: 8px; padding: 16px 18px 4px; }
    .dw-modal__title { font-size: 20px; overflow-wrap: anywhere; }
    .dw-modal__mark { width: 32px; height: 32px; }
    .dw-modal__body { flex: 1 1 auto; min-height: 0; max-height: none; gap: 10px; margin-right: 6px; padding: 6px 6px 12px 18px; font-size: 14px; line-height: 1.45; }
    .dw-modal__body h3 { font-size: 16px; }
    .dw-modal__foot { flex-shrink: 0; flex-wrap: wrap; gap: 8px; padding: 4px 18px 16px; }
    .dw-modal .dw-button { font-size: 14px; padding: 8px 14px; }
    .dw-slots { height: auto; overflow: visible; gap: 0.6em; }
    .dw-cat { flex-wrap: wrap; column-gap: 0.5em; row-gap: 0; padding-right: 0.2em; }
    .dw-cat__label { flex: 1 1 7em; }
    .dw-slot__item { max-width: 45%; }
}
@media (prefers-reduced-transparency: reduce) {
    .dw-toast { background: #e8ddc5; -webkit-backdrop-filter: none; backdrop-filter: none; }
}
@media (prefers-contrast: more) {
    :root { --dw-hairline: #9c7621; --dw-line: rgba(156, 118, 33, 0.6); --dw-muted: rgba(43, 36, 24, 0.85); }
    .dw-seg { border: 1px solid #9c7621; }
}
`;
