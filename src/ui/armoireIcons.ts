/** Line icons of the wardrobe (24 × 24, stroked with the text colour). */
const SVG_NS = "http://www.w3.org/2000/svg";

const PATHS = {
    hanger: ["M12 6a2 2 0 1 1 2 2c-1 0-2 .7-2 2v1", "M12 11L3 17.5a1 1 0 0 0 .6 1.8h16.8a1 1 0 0 0 .6-1.8L12 11z"],
    drawers: ["M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M3 12h18M10 8h4M10 16h4"],
    chest: ["M4 4h16a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M5 9v11h14V9M10 13h4"],
    gear: ["M12 9a3 3 0 1 1 0 6a3 3 0 0 1 0-6z", "M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"],
    close: ["M6 6l12 12M18 6L6 18"],
    save: ["M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z", "M8 3v5h7V3M8 21v-7h8v7"],
    importCode: ["M12 3v12M7 10l5 5 5-5M4 17v3h16v-3"],
    exportCode: ["M12 15V3M7 8l5-5 5 5M4 17v3h16v-3"],
    search: ["M11 4a7 7 0 1 1 0 14a7 7 0 0 1 0-14z", "M21 21l-4.5-4.5"],
    reorder: ["M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4"],
    trash: ["M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"],
    check: ["M5 12l5 5 9-10"],
    pen: ["M4 20h4L19 9l-4-4L4 16z"],
    copy: ["M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z", "M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"],
    dress: ["M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c0 2-2 3-4 3S8 5 8 3z"],
    sliders: ["M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1", "M15 4a2 2 0 1 1 0 4a2 2 0 0 1 0-4zM9 10a2 2 0 1 1 0 4a2 2 0 0 1 0-4zM17 16a2 2 0 1 1 0 4a2 2 0 0 1 0-4z"],
    palette: ["M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"],
    lock: ["M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z", "M8 11V7a4 4 0 0 1 8 0v4"],
    pin: ["M9 3h6l-1 6 4 4H6l4-4z", "M12 13v8"],
    arrow: ["M5 12h14M13 6l6 6-6 6"],
    up: ["M6 15l6-6 6 6"],
    down: ["M6 9l6 6 6-6"],
    restore: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5", "M12 8v4l3 2"],
    plus: ["M12 5v14M5 12h14"]
} as const;

export type ArmoireIcon = keyof typeof PATHS;

export function armoireIcon(name: ArmoireIcon, filled = false): SVGElement {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", filled ? "currentColor" : "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("dw-icon");
    for (const d of PATHS[name]) {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", d);
        svg.append(path);
    }
    return svg;
}

/** The brass hanger hook above each outfit. */
export function hangerHook(): SVGElement {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 92 40");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("dw-hanger__hook");
    for (const d of ["M46 14V9a5 5 0 1 1 5-5", "M46 14L6 36h80z"]) {
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", d);
        svg.append(path);
    }
    return svg;
}
