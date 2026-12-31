import { afterEach, describe, expect, it } from "vitest";
import { runStudio } from "@/studio/StudioScreen";
import { studio } from "@/studio/state";

afterEach(() => {
    studio.dummy = null;
});

describe("Drawing the Studio's mannequin", () => {
    it("lets BC redraw it when an image of the outfit finishes loading", () => {
        const redrawn: boolean[] = [];
        Object.assign(globalThis, {
            AssetGroup: [],
            MainCanvas: { save: () => undefined, restore: () => undefined, fillRect: () => undefined, beginPath: () => undefined, roundRect: () => undefined, fill: () => undefined },
            CharacterAppearanceSetHeightModifiers: () => undefined,
            // As in BC: the canvas is rebuilt only when the flag is up.
            DrawCharacter: (character: Character) => {
                redrawn.push(character.MustDraw);
                character.MustDraw = false;
            }
        });
        const dummy = { MustDraw: false } as Character;
        studio.dummy = dummy;
        studio.mode = "items";

        runStudio();
        dummy.MustDraw = true; // what BC's image cache does once the image is there
        runStudio();
        runStudio();

        expect(redrawn).toEqual([false, true, false]);
    });
});
