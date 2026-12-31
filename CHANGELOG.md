# Changelog

## Unreleased

- New look everywhere (wardrobe, Studio, dialogs, notifications): slate and pastel, with rounded cards on thick coloured edges. The mirror and the Studio mannequin are framed like instant photos.
- Font: Fredoka for titles, buttons and names, included in the mod; SF Pro (or SF Compact) for small text when it is on the device, otherwise the system's own font.

- Wardrobe: drawers and outfits share one screen. The drawers stay on the left (a list above the outfits on small screens), a click shows their outfits next to them, ready to try, wear or open in the Studio.
- Wardrobe: the search covers every drawer and says where each outfit is; it finds drawers by name too, and offers to create one that does not exist.
- Wardrobe: clicking the chosen outfit again no longer unselects it; the cross on its card goes back to the current look.
- Wardrobe: "Empty the wardrobe" is only in "Backup & settings", away from the everyday buttons. The recent drawers row and the letter index are gone: the drawers are always in view.

- Studio: the color panel has the same size as in the game's own menu, so it no longer runs off the bottom and scrolls.

- Studio: an outfit opened before its images had loaded (Studio clicked right after picking it) no longer stays missing until the Studio is opened again.

- Items the game does not find (add-on not loaded) are no longer lost: saving from the Studio and importing a code keep them in the outfit, and a message says how many. Wearing an outfit also says how many were left out.

- Hair and body: an item the game does not find (add-on updated or not loaded) no longer empties its slot, which gave default hair or a default body.

- echo-clothing-ext: keeping your own front or back hair keeps its add-on hair too; worn add-on hair, eyes and body that would hide the outfit's are listed in "Choose items" (hair comes off by default, eyes and body when ticked). The preview is rebuilt once the add-on has loaded.

- Studio: padlock icons sit in the top left corner of their zone whatever the character's height (they were shifted up and left on shorter characters).

- Opening the wardrobe or the Studio no longer logs "Failed to load text strings for screen!" in the console.

- Codes exported by the game ("Export (BCX)"...): per-layer settings (layer priorities, moves, sizes, rotations) are read back instead of being lost. The layering screen showed their boxes empty. Outfits already saved with them are repaired when worn or opened in the Studio.

- Divine Padlock: offered among the padlocks when that mod is loaded (on yourself, or on someone running it who lets you lock her). Outfits saved with one put it back as a Divine Padlock; "Choose items" lists it as its own lock; codes carry it the way that mod sends it.

- Selecting several outfits: a selection mode in the toolbar (every click ticks), "Tick all" / "Untick all" (the search's results only, when searching), shift-click for a range, and "New drawer…" in "Move to" to create one and move the outfits into it.

- The default drawer ("Main") can be renamed to anything; typing "Main" again gives it back its usual name. Its outfits stay in "Main" for BC Outfit Manager and backups, and backups carry the new name.

- Mirror: outfits with an edging vibrator or chastity belt no longer crash the game while being previewed (with WCE, ECHS and other arousal-meter mods).

- Outfit list: the tick is a checkbox with a tooltip (it ticks several outfits to move or delete); while some are ticked, clicking a row ticks it; the outfit shown is in bold.

- Preview of the character as she is: restraints whose layers depend on her pose (legs, boots...) show again; the preview also follows an item swapped for another.

- Wearing an outfit asks first (Yes / No).
- Reopening the wardrobe shows the character as she is now, not the last outfit looked at.
- Preview of someone else: their hair, eyes, body and locks show again (BC's permission checks replaced them with defaults).
- echo-clothing-ext: its hair groups count as hair (hair-only outfits included), new hair from an outfit removes the mod hair that would hide it, and the Studio lists its items.
- "No outfit here yet" no longer shows under a list of folders.
- The outfit counter shows the whole wardrobe against the 1000 limit, not only the open folder.
- "Choose items": long lists scroll again (they were cut at the window height); the tabs stay on top while scrolling.
- Outfit Studio: the item grid uses the parchment theme (worn, crafted and blocked items keep distinct looks), with a themed scrollbar and tooltips.
- Scrolling: the outfit list and the Studio grid no longer jump back to the top after a click; scrolling past outfits no longer rebuilds the preview for each one.
- "Choose items": the preview follows each choice live; the window sits over the list so the preview stays visible.
- "Import an outfit" (was "Import a code") also takes outfit JSON, pasted or loaded from a .json file; a full backup file goes through restore.
- Hover: clearer on every button, row and tab; tabs, checkboxes and "Choose items" rows now react; the toolbar's tooltips are no longer cut off.
- Crafted items keep their saved state when worn again: type, effects and layering are no longer reset to the craft's presets.
- Item effects come from the saved options again, which also repairs outfits saved with the wrong effects by earlier versions.
- Outfits no longer change when a worn copy of their items is edited.
- Outfits and codes in the short item format (`N`, `G`, `C`, `P`, `K`) are read.
- Dialogs: the field no longer overflows, destructive buttons are red, "Choose items" keeps one height and uses themed checkboxes.
- "Choose items" (was "Slots"): tabs per section, now with restraints; locked slots show as locked; on someone else, only clothing and restraints are listed.
- "Delete everything" is also on the outfits toolbar, and asks three times: counts with a backup offer, the typed word, a last check.

## 1.0.0

First version.

- New name, storage key and command (`/dwardrobe`): runs next to BC Outfit Manager.
- New interface: outfit list with search and hover preview, folders, backup and settings pages, Outfit Studio toolbars.
- English and French.
- BC Outfit Manager outfits are copied on first start; its data is not changed.
- Compact storage, up to 1000 outfits.
