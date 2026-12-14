# Divine Wardrobe

A [Bondage Club](https://www.bondage-europe.com/) mod to save, preview and share outfits. Compact storage, hover preview and an Outfit Studio. It is a separate addon, so it can run next to BC Outfit Manager.

[Version française](LISEZMOI.md)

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

- **Outfits**: save what is worn (restraints, locks, crafts, colours, layering), wear it, rename, reorder, search, copy its code.
- **Preview**: hover an outfit to see it on the character before wearing it.
- **Choose items**: per outfit, pick slot by slot what reaches the person you dress (clothing, cosplay, hair, body, restraints, collar, piercings, padlocks) and what she keeps. Restraints she wears that the outfit has nothing for stay, unless you tick them to take them off. "All from the outfit" and "Keep all mine" set every slot at once. Also reachable from the "Put it on?" question.
- **Crafts**: crafted items keep their saved type, effects and layering instead of going back to the craft's presets.
- **Padlocks**: replace the outfit's locks with another one (combination, password, timer) when wearing it or copying its code.
- **Folders**: sort outfits and move several at once.
- **Outfit Studio**: build an outfit on a mannequin, with item properties, locks, colours, layering and appearance.
- **Codes**: import and export codes compatible with BCX and BC Outfit Manager. Import also takes outfit JSON, pasted or from a .json file.
- **Backup**: save everything to a file and restore it, merged or replaced. Deleting everything asks three times and offers a backup first.
- **Languages**: English and French. Settings › Language.

Up to 1000 outfits, kept in your browser's local storage.

## Coming from BC Outfit Manager

The first time it starts, Divine Wardrobe copies your BC Outfit Manager outfits. BC Outfit Manager's data is not changed. Backup › Import again copies them again later, without removing anything. BC Outfit Manager backup files can be restored too.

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
