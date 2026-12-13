// ==UserScript==
// @name         Divine Wardrobe
// @namespace    https://github.com/Stro0dle/divine-wardrobe
// @version      1.0.0
// @description  Save, preview and share outfits in Bondage Club.
// @author       Stro0dle
// @license      GPL-3.0-or-later
// @match        https://*.bondageprojects.elementfx.com/R*/*
// @match        https://*.bondage-europe.com/R*/*
// @match        https://*.bondageeurope.com/R*/*
// @match        https://*.bondageprojects.com/R*/*
// @match        https://*.bondage-asia.com/club/R*
// @icon64       data:image/svg+xml,<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="%238a5a1c" stroke-width="1.6" stroke-linejoin="round"><path d="M9 3h6l1 3-2 3 5 12H5l5-12-2-3z" fill="%23d4a64a"/></svg>
// @homepageURL  https://github.com/Stro0dle/divine-wardrobe
// @updateURL    https://github.com/Stro0dle/divine-wardrobe/raw/main/divine-wardrobe.user.js
// @downloadURL  https://github.com/Stro0dle/divine-wardrobe/raw/main/divine-wardrobe.user.js
// @run-at       document-end
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  const load = (attempt) => {
    if (typeof window.ImportBondageCollege !== 'function') return setTimeout(() => load(attempt), 500);
    const script = document.createElement('script');
    script.crossOrigin = 'anonymous';
    script.src = `https://stro0dle.github.io/divine-wardrobe/bundle.js?${Date.now()}`;
    script.onerror = () => {
      script.remove();
      if (attempt < 5) setTimeout(() => load(attempt + 1), attempt * 3000);
    };
    document.head.appendChild(script);
  };
  load(1);
})();
