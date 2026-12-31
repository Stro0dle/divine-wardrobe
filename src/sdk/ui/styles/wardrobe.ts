export const WARDROBE_CSS = `
.dw-local { background: rgba(186, 187, 241, 0.12); border-radius: 0.5em; padding: 0.3em 0.6em; margin: 0.2em 0; }
.dw-local__action { display: inline-flex; margin: 0.3em 0.4em 0 0; padding: 0.25em 0.85em; font-size: 0.9em; border-radius: 1em; }

.dw-iconbtn--small { width: 1.6em; height: 1.6em; background: transparent; }
.dw-iconbtn--small:disabled { opacity: 0.35; cursor: default; }
.dw-iconbtn--small:disabled:hover { background: transparent; color: var(--dw-muted); }
.dw-iconbtn--danger:hover { background: var(--dw-danger); color: var(--dw-accent-ink); }

.dw-wardrobe { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 24em; gap: 1.2em; }
.dw-wardrobe__side { display: flex; flex-direction: column; gap: 0.7em; min-height: 0; }
/* Above the list, so its tooltips show over it. */
.dw-toolbar { display: flex; align-items: center; gap: 0.5em; position: relative; z-index: 20; }
.dw-toolbar__search { flex: 1; min-width: 6em; }
.dw-wardrobe__list { flex: 1; min-height: 0; }
.dw-wardrobe__list > .dw-section__body { flex: 1; min-height: 0; padding: 0; overflow: hidden; }
.dw-wardrobe__list > .dw-section__body > * { margin: 0 !important; }
.dw-list-head { display: flex; align-items: baseline; gap: 0.6em; padding: 0.55em 0.85em; border-bottom: 1px solid var(--dw-line); }
.dw-list-head__title { flex: 1; font-family: var(--dw-display-font); font-weight: 600; color: var(--dw-accent-2); }
.dw-list-head__count { font-size: 0.78em; color: var(--dw-dim); font-variant-numeric: tabular-nums; }
.dw-list { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; }
.dw-list > * { flex-shrink: 0; }
.dw-list-row {
    display: flex; align-items: center; gap: 0.6em; width: 100%; padding: 0.45em 0.85em; position: relative;
    background: transparent; border: none; color: var(--dw-text); font: inherit; font-size: 0.9em; text-align: left; cursor: pointer;
}
.dw-list-row + .dw-list-row { border-top: 1px solid var(--dw-line); }
.dw-list-row { transition: background 120ms ease; }
.dw-list-row:hover { background: rgba(186, 187, 241, 0.12); }
.dw-list-row--focused, .dw-list-row--focused:hover { background: rgba(186, 187, 241, 0.3); box-shadow: inset 0.2em 0 0 var(--dw-accent-fill); }
.dw-list-row--folder { color: var(--dw-accent-2); font-weight: 500; }
.dw-list-row--folder svg { width: 0.95em; height: 0.95em; }
.dw-list-row__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-list-row__meta { font-size: 0.8em; color: var(--dw-dim); }
.dw-list-row__actions { display: flex; gap: 0.15em; opacity: 0; transition: opacity 120ms ease; }
.dw-list-row:hover .dw-list-row__actions, .dw-list-row:focus-within .dw-list-row__actions, .dw-list-row__actions--shown { opacity: 1; }
.dw-tick {
    width: 1.25em; height: 1.25em; border-radius: 50%; border: 1.5px solid var(--dw-line-strong); flex-shrink: 0; padding: 0;
    display: inline-flex; align-items: center; justify-content: center; background: transparent; color: var(--dw-accent-ink); cursor: pointer;
}
.dw-tick svg { width: 0.65em; height: 0.65em; opacity: 0; }
/* A checkbox, not a radio: it ticks several outfits, the row click shows one. */
.dw-list-row .dw-tick { border-radius: 0.3em; }
.dw-list-row--focused .dw-list-row__name { font-weight: 600; }
.dw-tick:hover { border-color: var(--dw-accent-fill); background: var(--dw-hover); }
/* In "Choose items", ticked = comes from the outfit; an emptied slot ticks in red. */
.dw-list-row--selected .dw-tick, .dw-slot--apply .dw-tick { background: var(--dw-accent-fill); border-color: var(--dw-accent-fill); }
.dw-slot--remove .dw-tick { background: var(--dw-danger); border-color: var(--dw-danger); color: var(--dw-accent-ink); }
.dw-list-row--selected .dw-tick svg, .dw-slot--apply .dw-tick svg, .dw-slot--remove .dw-tick svg { opacity: 1; }
.dw-check {
    appearance: none; -webkit-appearance: none; margin: 0; width: 1.2em; height: 1.2em; flex-shrink: 0; cursor: pointer;
    border: 1.5px solid var(--dw-line-strong); border-radius: 0.3em; background: var(--dw-field) center / 80% no-repeat;
}
.dw-check:checked, .dw-check:indeterminate { background-color: var(--dw-accent-fill); border-color: var(--dw-accent-fill); }
.dw-check:checked { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.5 8.5l3 3 6-6.5' fill='none' stroke='%23232634' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
.dw-check:indeterminate { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 8h8' stroke='%23232634' stroke-width='2.2' stroke-linecap='round'/%3E%3C/svg%3E"); }
.dw-check:hover:not(:checked):not(:indeterminate) { border-color: var(--dw-accent-fill); background-color: #303446; }
.dw-check:focus-visible { outline: none; box-shadow: 0 0 0 0.2em rgba(186, 187, 241, 0.35); }
.dw-bulk { display: flex; align-items: center; gap: 0.5em; padding: 0.45em 0.85em; background: var(--dw-card-2); border: 1px solid var(--dw-hairline); border-radius: 0.65em; }
.dw-bulk[hidden] { display: none; }
.dw-bulk__count { flex: 1; font-size: 0.85em; font-weight: 600; color: var(--dw-accent-2); }
.dw-bulk .dw-popup { width: auto; }
.dw-focus > .dw-section__body { gap: 0.55em; padding: 0.7em 0.85em; }
.dw-focus > .dw-section__body > * { margin: 0 !important; }
.dw-focus__head { display: flex; align-items: baseline; gap: 0.6em; min-width: 0; }
.dw-focus__name { margin: 0; flex: 1; min-width: 0; font-family: var(--dw-display-font); font-weight: 600; font-size: 1.05em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-focus__folder { margin: 0; font-size: 0.78em; color: var(--dw-dim); }
.dw-focus__hint, .dw-focus__note { margin: 0; font-size: 0.8em; color: var(--dw-muted); }
.dw-focus__actions { display: flex; flex-wrap: wrap; gap: 0.45em; }
.dw-focus__actions .dw-button:disabled { opacity: 0.5; cursor: not-allowed; }
.dw-focus__padlock { display: flex; align-items: center; gap: 0.5em; color: var(--dw-accent-2); }
.dw-focus__padlock .dw-popup { flex: 1; }
.dw-wardrobe > .dw-stage { min-height: 0; }

.dw-field { display: flex; flex-direction: column; gap: 0.35em; margin: 0.6em 0; }
.dw-field__controls { display: flex; align-items: center; gap: 0.5em; flex-wrap: wrap; }
.dw-field__controls .dw-input { flex: 1; min-width: 5em; }

.dw-slots { display: flex; flex-direction: column; gap: 0.8em; height: min(50vh, 26em); overflow-y: auto; }
/* No shrinking: with overflow hidden it would be cut to the box height and .dw-slots would have nothing to scroll. */
.dw-slots__section { display: flex; flex-direction: column; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 1em; overflow: hidden; }
.dw-slots__section[hidden] { display: none; }
.dw-slots__detail { display: flex; flex-direction: column; gap: 0.5em; }
/* Opaque with a modal-colour ring, so rows scrolling under the header vanish cleanly. */
.dw-slots__bar {
    position: sticky; top: 0; z-index: 1; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 1em;
    background: linear-gradient(var(--dw-fill), var(--dw-fill)), #292c3c; box-shadow: 0 0 0 0.45em #292c3c;
}
.dw-slots::-webkit-scrollbar { width: 10px; }
.dw-slots::-webkit-scrollbar-button { display: none; height: 0; }
.dw-slots::-webkit-scrollbar-track { border-radius: 10px; border: 3px solid transparent; background-clip: padding-box; background-color: rgba(186, 187, 241, 0.14); }
.dw-slots::-webkit-scrollbar-thumb { border-radius: 10px; border: 3px solid transparent; background-clip: padding-box; background-color: var(--dw-accent-fill); min-height: 40px; }
.dw-toolbar__danger { color: var(--dw-danger-text); }
.dw-button.dw-toolbar__danger:hover { background: var(--dw-danger-hover); }
.dw-slots__head { display: flex; align-items: center; gap: 0.6em; padding: 0.45em 0.8em; background: var(--dw-card-2); }
.dw-slots__title { flex: 1; font-weight: 600; color: var(--dw-accent-2); }
.dw-slots__count { font-size: 0.8em; color: var(--dw-dim); }
.dw-slot {
    display: flex; align-items: center; gap: 0.6em; width: 100%; padding: 0.4em 0.8em; border: none; border-top: 1px solid var(--dw-line);
    background: transparent; font: inherit; font-size: 0.9em; text-align: left; color: var(--dw-text); cursor: pointer;
}
.dw-slot__name { flex: 1; min-width: 0; }
.dw-slot__item { color: var(--dw-muted); font-size: 0.85em; max-width: 50%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dw-slot--apply { background: rgba(186, 187, 241, 0.16); }
.dw-slot--remove { background: rgba(231, 130, 132, 0.12); }
.dw-slot--remove .dw-slot__item { text-decoration: line-through; }
.dw-slot--fixed { opacity: 0.55; cursor: default; }
.dw-slot[aria-pressed] .dw-tick { border-radius: 0.3em; }
.dw-slots__overview { display: flex; flex-direction: column; gap: 0.6em; }
.dw-cats__quick { display: flex; gap: 0.5em; flex-wrap: wrap; }
.dw-cats__quick > .dw-button { flex: 1; }
.dw-cats { display: flex; flex-direction: column; flex-shrink: 0; border: 1px solid var(--dw-hairline); border-radius: 1em; overflow: hidden; }
.dw-cat { display: flex; align-items: center; gap: 0.6em; min-height: 2.3em; padding: 0.15em 0.4em 0.15em 0.8em; border-top: 1px solid var(--dw-line); }
.dw-cat:first-child { border-top: none; }
.dw-cat__label { flex: 1; min-width: 0; display: flex; align-items: center; gap: 0.6em; cursor: pointer; font-weight: 600; color: var(--dw-accent-2); }
.dw-cat__summary { font-size: 0.8em; color: var(--dw-muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
/* A text link, not eight framed buttons stacked in a column. */
.dw-modal .dw-cat__more { font-size: 0.85em; padding: 0.25em 0.5em; border-color: transparent; background: none; box-shadow: none; color: var(--dw-accent-2); }
.dw-modal .dw-cat__more::after { content: "›"; margin-left: 0.35em; font-size: 1.2em; line-height: 0.8; color: var(--dw-dim); }
.dw-modal .dw-cat__more:hover { background: var(--dw-hover); }
.dw-cat--off .dw-cat__label { color: var(--dw-dim); font-weight: 500; cursor: default; }
.dw-cat--off .dw-cat__more { visibility: hidden; }
/* A tint on top of the row's own state colour. */
.dw-slot:not(.dw-slot--fixed):hover { background-image: linear-gradient(rgba(186, 187, 241, 0.14), rgba(186, 187, 241, 0.14)); }
.dw-help { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 0.45em; text-align: left; }
`;
