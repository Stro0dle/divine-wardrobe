# Divine Wardrobe

A [Bondage Club](https://www.bondage-europe.com/) mod to save, preview and share outfits. A mirror to try outfits on, item-by-item choices, drawers, padlock swaps and an Outfit Studio. It is a separate addon, so it can run next to BC Outfit Manager.

## Installation

**Tampermonkey (recommended, auto-updates):** install [Tampermonkey](https://www.tampermonkey.net/), open [divine-wardrobe.user.js](https://github.com/Stro0dle/divine-wardrobe/raw/main/divine-wardrobe.user.js) and click **Install**.

**Bookmark:** create a bookmark with this URL and click it each time Bondage Club is open:

```
javascript:(()=>{const s=document.createElement('script');s.crossOrigin='anonymous';s.src='https://stro0dle.github.io/divine-wardrobe/bundle.js?'+Date.now();document.head.appendChild(s);})();
```

Use only one of the two.

## Opening it

- Click a character, then the dress icon at the bottom left of the dialog.
- Or type `/dwardrobe` in chat. Add a name or member number to dress someone else: `/dwardrobe Alice`, `/dwardrobe 12345`.

## Features

### The wardrobe (outfits)

- **Store the current outfit** of the person you dress: clothes, hair, body, restraints, padlocks, crafts, colours and layering. Saving someone else's outfit keeps their hair and body, not yours.
- **Mirror**: click a hanger, or hover it with a mouse, to try the outfit on the character. Nothing changes until you put it on. Restraints and poses show as they would be.
- **Put it on**: double-click a hanger, or use "Put it on". It asks first, and anything locked on the character stays as it is.
- **Search** every drawer at once: each result says which drawer it is in.
- **Rename**, **delete**, **copy the code** of an outfit, or **reorder** the rail (move earlier / later).
- **Tick several outfits** to move them to another drawer (or a new one, created on the spot) or delete them at once. The tick button in the toolbar turns on selection mode, where every click ticks; "Tick all" takes every outfit on the rail, or only the search's results; shift-click ticks a whole range.
- **Copy the current outfit's code** without saving it.
- Each outfit shows what it holds: number of items, padlocks, hair only, body only.

### Choose items

Per outfit, pick slot by slot what reaches the person you dress, and what they keep. The mirror follows each choice live.

- Sections: clothes, cosplay items, hair, body, restraints, collar, piercings, padlocks.
- Restraints, collars and piercings the person wears that the outfit has nothing for stay on, unless you tick them to take them off.
- The body stays yours unless you tick it.
- "All from the outfit" and "Keep all mine" set every slot at once; "Reset" goes back to the default.
- Locked slots show as locked. Items from an add-on that isn't loaded show greyed out.
- Choices are kept for the session. "Store a copy with these items" saves the result as a new outfit.
- Also reachable from the "Put it on?" question ("Choose items…").

### Padlocks

When wearing an outfit or copying its code, keep the original locks, remove them, or swap them for another one:

- **Combination**: 4 digits, random or your own.
- **Password**: letters, random or your own, with a hint.
- **Timer**: duration, what happens when time is up (keep the item, remove it, random), whether others can add or remove time, whether the time left shows.
- **[Divine Padlock](https://github.com/Stro0dle/divine-padlock)**: offered when that mod is loaded, on yourself or on someone running it who lets you lock her. Its keyholders, timer and other settings are set in Divine Padlock afterwards.

Outfits saved with a Divine Padlock keep it: worn again with "Keep", it goes back on as a Divine Padlock (as an exclusive padlock where that mod isn't running). "Choose items" lists it as its own lock.

### Drawers (folders)

- The drawers stay beside the outfits; click one to see what it holds. On small screens they are a list above the outfits.
- Create, rename and delete drawers (a drawer must be empty to be deleted). "Main" is the default drawer, always first. It can be renamed to anything (pen button next to its name); typing "Main" again gives it back its usual name. Only the name shown changes, so backups and BC Outfit Manager still see "Main".
- **Pin** drawers to keep them at the top.
- **Sort** A → Z, by recent use or by size. The search finds drawers by name too.
- Searching a name that doesn't exist offers to create that drawer.

### Outfit Studio

Build an outfit on a mannequin, then save it.

- Click a zone on the mannequin, then an item. Items blocked by your permissions, the pose or another item are greyed out.
- Edit item properties, colours and layering. Add, set up and remove game padlocks.
- "Appearance" opens the game's editor on the mannequin.
- "Remove restraints" keeps clothing and body; "New outfit" starts again from your appearance without restraints.
- Save as a new outfit, or overwrite the one you are editing.
- Import and copy codes from the Studio too.

### Codes

- Import and export codes compatible with BCX and BC Outfit Manager.
- Import also takes outfit JSON, pasted or loaded from a .json file. A full backup file goes through restore.
- Outfits and codes in the short item format are read.

### Crafts

Crafted items keep their saved type, effects and layering when worn again, instead of going back to the craft's presets.

### Backup & settings

- **Save to a file**: every outfit and every drawer.
- **Restore from a file**: a Divine Wardrobe or BC Outfit Manager file. Add to your outfits or replace everything; for outfits with the same name, choose yours or the file's.
- **Take back BCOM's outfits**: copies BC Outfit Manager's outfits from this browser again, without doubling those already here.
- **Empty the wardrobe**: asks three times (counts with a backup offer, the typed word, a last check). Settings stay.
- **Language**: game language, English or French.
- **Space used**: outfits against the limit, drawers, size.

### Phones and small screens

On short screens the wardrobe switches to a compact layout with larger text and touch targets. Tap a hanger to try it in the mirror, then "Put it on". Dialogs scroll when they don't fit.

### Limits

Up to 1000 outfits, compressed in your browser's local storage. Back up to a file before clearing site data or changing browser.

## Coming from BC Outfit Manager

The first time it starts, Divine Wardrobe copies your BC Outfit Manager outfits. BC Outfit Manager's data is not changed. Backup & settings › Take back BCOM's outfits copies them again later, without removing anything. BC Outfit Manager backup files can be restored too.

## With clothing add-ons (Echo, SCE)

Items and hair from [echo-clothing-ext](https://github.com/SugarChain-Studio/echo-clothing-ext) are saved and worn like the others. Its hair counts as hair, and the Studio lists its items. In "Choose items", its extra slots (🍔Cloth 2, 🍔Wings 2...) sit in their category, right after the slot they copy.

The same goes for [SCE](https://github.com/Proudkiller0015/sce): its clothes and its extra slots ("Upper Clothing 2"...) are saved and worn like the others. For both, load the add-on before opening an outfit that uses them, or those items are skipped ("Choose items" shows them greyed out).

## Development

```
npm install
npm run check      # typecheck, tests, build, smoke test
```

`npm run build` writes `dist/bundle.js` and a standalone userscript, `dist/divine-wardrobe.user.js`.

Every push to `main` publishes the bundle to GitHub Pages.

## Credits

- Interface from [Divine Padlock](https://github.com/Stro0dle/divine-padlock).

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

Icons: [Font Awesome Free](https://fontawesome.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Title font: [Fredoka](https://github.com/hafontia/Fredoka-One), [SIL Open Font License 1.1](src/assets/fredoka-OFL.txt).
