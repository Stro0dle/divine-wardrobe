export const BASE_CSS = `
:root {
    --dw-ui-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif;
    --dw-display-font: "Palatino Linotype", "Book Antiqua", Palatino, "Cormorant Garamond", Georgia, serif;
    --dw-sidebar: #d6c8aa;
    --dw-card: #e8ddc5;
    --dw-card-2: #dfd3b8;
    --dw-fill: rgba(180, 138, 44, 0.12);
    --dw-fill-2: rgba(180, 138, 44, 0.07);
    --dw-field: #efe6d2;
    --dw-line: rgba(122, 92, 30, 0.2);
    --dw-line-strong: rgba(180, 138, 44, 0.5);
    --dw-hairline: #bfa267;
    --dw-text: #0f0b06;
    --dw-muted: rgba(15, 11, 6, 0.86);
    --dw-dim: rgba(15, 11, 6, 0.62);
    --dw-accent: #5e420b;
    --dw-accent-2: #523908;
    --dw-accent-fill: #b38a35;
    --dw-accent-hover: #9f7a2c;
    --dw-accent-ink: #ffffff;
    --dw-accent-soft: rgba(201, 162, 74, 0.14);
    --dw-frame: #a98434;
    --dw-ok: #2e8b45;
    --dw-info: #2f6fd6;
    --dw-info-text: #1f55b0;
    --dw-warn: #c77700;
    --dw-danger: #c8402f;
    --dw-danger-text: #9a1d16;
    --dw-ease: cubic-bezier(0.32, 0.72, 0, 1);
    --dw-hover: rgba(180, 138, 44, 0.18);
    --dw-press: rgba(180, 138, 44, 0.28);
    --dw-danger-hover: rgba(200, 64, 47, 0.14);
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
.dw-el ::-webkit-scrollbar-thumb { background: rgba(180, 138, 44, 0.35); border-radius: 1em; }
.dw-el ::-webkit-scrollbar-track { background: transparent; }
.dw-el :focus-visible { outline: 0.15em solid var(--dw-accent); outline-offset: 0.12em; }
.dw-el .dw-input:focus-visible, .dw-input:focus-visible { outline: none; }
`;
