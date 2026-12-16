/** Icon tile colours (Apple system palette, dark). */
export const TINT = {
    bronze: "#d1a94f",
    orange: "#ff9f0a",
    yellow: "#ffd60a",
    green: "#30d158",
    blue: "#0a84ff",
    purple: "#bf5af2",
    red: "#ff453a",
    gray: "#8e8e93"
} as const;

/** Glyph colour that stays legible on a tile of colour `tint`. */
export function tileInk(tint: string): string {
    return tint === TINT.yellow ? "#3d3000" : tint === TINT.bronze ? "#2b1d06" : "#fff";
}
