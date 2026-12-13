import LZString from "lz-string";

export class FakeStorage {
    private readonly map = new Map<string, string>();

    constructor(public quota = 5_000_000) {}

    used(): number {
        let total = 0;
        for (const [key, value] of this.map) total += key.length + value.length;
        return total;
    }

    getItem(key: string): string | null {
        return this.map.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        const previous = this.map.get(key);
        const delta = key.length + value.length - (previous === undefined ? 0 : key.length + previous.length);
        if (this.used() + delta > this.quota) throw new DOMException("quota", "QuotaExceededError");
        this.map.set(key, String(value));
    }

    removeItem(key: string): void {
        this.map.delete(key);
    }
}

Object.assign(globalThis, { LZString, localStorage: new FakeStorage() });
