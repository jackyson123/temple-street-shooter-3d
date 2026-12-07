import { describe, expect, it } from "vitest";
import {
  comboLabelFor,
  FEVER_MULTIPLIER,
  multiplierFor,
} from "@/lib/game/constants";
import { TARGET_SPECS } from "@/lib/game/types";

describe("combo scoring", () => {
  it("steps through the multiplier tiers", () => {
    expect(multiplierFor(0)).toBe(1);
    expect(multiplierFor(2)).toBe(1);
    expect(multiplierFor(3)).toBe(2);
    expect(multiplierFor(5)).toBe(2);
    expect(multiplierFor(6)).toBe(3);
    expect(multiplierFor(9)).toBe(3);
    expect(multiplierFor(10)).toBe(FEVER_MULTIPLIER);
    expect(multiplierFor(40)).toBe(FEVER_MULTIPLIER);
  });

  it("labels the current streak", () => {
    expect(comboLabelFor(1)).toBe("×1");
    expect(comboLabelFor(3)).toBe("×2");
    expect(comboLabelFor(6)).toBe("×3");
    expect(comboLabelFor(12)).toBe("FEVER");
  });

  it("keeps the rare golden cat worth a real prize", () => {
    expect(TARGET_SPECS.goldcat.score).toBeGreaterThan(TARGET_SPECS.cat.score * 3);
    expect(TARGET_SPECS.shield.score).toBe(0);
  });
});
