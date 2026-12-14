import { describe, expect, it } from "vitest";
import { DIVINE_PADLOCK, savedLockName, stripLock, withPadlock } from "@/outfits/padlocks";

Object.assign(globalThis, { Player: { MemberNumber: 42 } });

describe("Divine Padlock", () => {
    it("is read from a base lock carrying its marker", () => {
        expect(savedLockName({ LockedBy: "ExclusivePadlock", UltimatePadlock: true } as ItemProperties)).toBe(DIVINE_PADLOCK);
        expect(savedLockName({ LockedBy: "OwnerPadlock", UltimatePadlock: true } as ItemProperties)).toBe(DIVINE_PADLOCK);
        expect(savedLockName({ LockedBy: "ExclusivePadlock" } as ItemProperties)).toBe("ExclusivePadlock");
        expect(savedLockName({ LockedBy: "TimerPadlock", UltimatePadlock: true } as ItemProperties)).toBe("TimerPadlock");
        expect(savedLockName(undefined)).toBeUndefined();
    });

    it("goes into codes as an exclusive padlock with the marker, like that mod sends it", () => {
        const property = withPadlock({ Effect: ["Block"] } as ItemProperties, DIVINE_PADLOCK, true) as Record<string, unknown>;
        expect(property).toMatchObject({ LockedBy: "ExclusivePadlock", UltimatePadlock: true, LockMemberNumber: 42 });
        expect(property.Effect).toEqual(["Block", "Lock"]);
    });

    it("loses its marker with the lock, so another lock never looks divine", () => {
        const divine = { LockedBy: "ExclusivePadlock", UltimatePadlock: true, Effect: ["Lock"] } as ItemProperties;
        expect(stripLock(divine)).toEqual({});
        const swapped = withPadlock(divine, "MetalPadlock", true);
        expect(savedLockName(swapped)).toBe("MetalPadlock");
        expect(swapped).not.toHaveProperty("UltimatePadlock");
    });
});
