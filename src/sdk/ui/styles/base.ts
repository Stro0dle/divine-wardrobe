import fredoka from "@/assets/fredoka.woff2";

/** Fredoka covers Latin letters only; the others fall back to the rest of the stack. */
export const BASE_CSS = `
@font-face { font-family: "DW Fredoka"; src: url("${fredoka}") format("woff2"); font-weight: 300 700; }
:root {
    --dw-ui-font: "SF Pro Text", "SF Pro", "SF Pro Display", "SF Compact Text", "SF Compact", -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif;
    --dw-display-font: "DW Fredoka", "SF Pro Display", "SF Pro", "SF Compact Display", "SF Compact", -apple-system, BlinkMacSystemFont, "Segoe UI Variable Display", "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif;
    --dw-sidebar: #292c3c;
    --dw-card: #292c3c;
    --dw-card-2: #414559;
    --dw-fill: rgba(186, 187, 241, 0.12);
    --dw-fill-2: rgba(186, 187, 241, 0.07);
    --dw-field: #232634;
    --dw-line: rgba(198, 208, 245, 0.14);
    --dw-line-strong: #7f80b8;
    --dw-hairline: rgba(198, 208, 245, 0.2);
    --dw-text: #e6eafc;
    --dw-muted: #c6d0f5;
    --dw-dim: #a5adce;
    --dw-accent: #f288b7;
    --dw-accent-2: #c6d0f5;
    --dw-accent-fill: #babbf1;
    --dw-accent-hover: #cbccf6;
    --dw-accent-ink: #232634;
    --dw-accent-soft: rgba(186, 187, 241, 0.14);
    --dw-ok: #a6d189;
    --dw-info: #8caaee;
    --dw-info-text: #a9c0f3;
    --dw-warn: #e5c890;
    --dw-danger: #e78284;
    --dw-danger-text: #f2a0a2;
    --dw-ease: cubic-bezier(0.32, 0.72, 0, 1);
    --dw-hover: rgba(186, 187, 241, 0.16);
    --dw-press: rgba(186, 187, 241, 0.28);
    --dw-danger-hover: rgba(242, 160, 162, 0.16);
}
.dw-el {
    box-sizing: border-box; font-family: var(--dw-ui-font); color: var(--dw-text); z-index: 10;
    -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;
}
.dw-el *, .dw-el *::before, .dw-el *::after { box-sizing: border-box; }
.dw-el svg { flex-shrink: 0; }
.dw-icon { width: 1em; height: 1em; overflow: visible; }
.dw-el[hidden], .dw-el [hidden] { display: none !important; }
.dw-el ::-webkit-scrollbar { width: 0.45em; height: 0.45em; }
.dw-el ::-webkit-scrollbar-thumb { background: rgba(198, 208, 245, 0.3); border-radius: 1em; }
.dw-el ::-webkit-scrollbar-track { background: transparent; }
.dw-el :focus-visible { outline: 0.15em solid var(--dw-accent); outline-offset: 0.12em; }
.dw-el .dw-input:focus-visible, .dw-input:focus-visible { outline: none; }
`;
