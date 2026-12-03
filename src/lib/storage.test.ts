import { afterEach, describe, expect, it } from "vitest";
import { STORAGE_KEY, loadStore, saveStore } from "./storage.ts";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "localStorage");
});

describe("saved properties", () => {
  it("round-trips named scenarios through local storage", () => {
    globalThis.localStorage = new MemoryStorage();
    const first = loadStore();
    expect(first.scenarios).toHaveLength(1);
    expect(first.scenarios[0]?.name).toBe("Sample — Hamilton triplex");
    const saved = {
      ...first,
      scenarios: [{ ...first.scenarios[0], name: "King St fourplex" }],
    };
    expect(saveStore(saved)).toBe(true);
    expect(loadStore().scenarios[0]?.name).toBe("King St fourplex");
    expect(loadStore().scenarios[0]?.inputs.units).toHaveLength(3);
  });

  it("keeps a saved rent when an older record is missing newer fields", () => {
    globalThis.localStorage = new MemoryStorage();
    globalThis.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        activeId: "kept",
        scenarios: [
          {
            id: "kept",
            name: "Partial",
            inputs: {
              units: [{ id: "u", name: "Upper", monthlyRent: 1800 }],
              loan: { amount: 400000, ratePercent: 5, amortizationYears: 25 },
            },
          },
        ],
      }),
    );
    const store = loadStore();
    expect(store.activeId).toBe("kept");
    expect(store.scenarios[0]?.inputs.units[0]?.monthlyRent).toBe(1800);
    expect(store.scenarios[0]?.inputs.vacancyPercent).toBe(5);
    expect(store.scenarios[0]?.inputs.targetDscr).toBe(1.2);
    expect(store.scenarios[0]?.inputs.loan.amount).toBe(400000);
    expect(store.scenarios[0]?.inputs.loan.compounding).toBe("semi-annual");
    expect(store.scenarios[0]?.inputs.managementPercent).toBe(0);
  });

  it("falls back to the sample when storage is unreadable", () => {
    globalThis.localStorage = new MemoryStorage();
    globalThis.localStorage.setItem(STORAGE_KEY, "{");
    expect(loadStore().scenarios[0]?.name).toBe("Sample — Hamilton triplex");
  });
});
