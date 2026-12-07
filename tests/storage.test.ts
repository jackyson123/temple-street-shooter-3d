import { describe, expect, it } from "vitest";
import { EMPTY_BESTS, loadBests, parseBests, saveBest } from "@/lib/game/storage";
import { STORAGE_KEY } from "@/lib/game/constants";

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.data.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe("high score storage", () => {
  it("treats missing or broken data as empty", () => {
    expect(parseBests(null)).toEqual(EMPTY_BESTS);
    expect(parseBests("not json")).toEqual(EMPTY_BESTS);
    expect(parseBests('{"time":"lots"}')).toEqual(EMPTY_BESTS);
  });

  it("reads both the wrapped and the legacy shape", () => {
    expect(parseBests('{"version":1,"bests":{"time":1200,"wave":800,"endless":90}}')).toEqual({
      time: 1200,
      wave: 800,
      endless: 90,
    });
    expect(parseBests('{"time":50,"wave":20}')).toEqual({ time: 50, wave: 20, endless: 0 });
  });

  it("keeps only the best score per mode", () => {
    const storage = new MemoryStorage();
    saveBest("time", 100, storage);
    saveBest("time", 60, storage);
    saveBest("wave", 300, storage);
    expect(loadBests(storage)).toEqual({ time: 100, wave: 300, endless: 0 });
    expect(storage.getItem(STORAGE_KEY)).toContain('"time":100');
  });

  it("survives a storage that refuses writes", () => {
    const broken = new MemoryStorage();
    broken.setItem = () => {
      throw new Error("quota");
    };
    expect(() => saveBest("time", 900, broken)).not.toThrow();
  });

  it("sanitises negative and fractional values", () => {
    expect(parseBests('{"time":-5,"wave":12.9,"endless":999999999999}')).toEqual({
      time: 0,
      wave: 12,
      endless: 9_999_999,
    });
  });
});
