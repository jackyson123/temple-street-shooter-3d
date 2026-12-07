import { describe, expect, it } from "vitest";
import { buildTargetPlan, endlessConfig, timeAttackShelfSpeed, waveConfig } from "@/lib/game/waves";
import { createRng } from "@/lib/game/rng";

describe("wave tuning", () => {
  it("ramps target score, ammo, speed and blockers", () => {
    const first = waveConfig(1);
    const fifth = waveConfig(5);
    expect(fifth.targetScore).toBeGreaterThan(first.targetScore);
    expect(fifth.ammo).toBeGreaterThan(first.ammo);
    expect(fifth.shelfSpeed).toBeGreaterThan(first.shelfSpeed);
    expect(first.shieldCount).toBe(0);
    expect(fifth.shieldCount).toBeGreaterThan(0);
  });

  it("never asks for more targets than the shelves can hold", () => {
    expect(waveConfig(40).targetCount).toBeLessThanOrEqual(15);
    expect(waveConfig(40).shieldCount).toBeLessThanOrEqual(4);
  });

  it("speeds the time-attack shelves up as the clock runs down", () => {
    expect(timeAttackShelfSpeed(0)).toBe(1);
    expect(timeAttackShelfSpeed(60)).toBeGreaterThan(timeAttackShelfSpeed(30));
    expect(timeAttackShelfSpeed(120)).toBeLessThanOrEqual(1.75);
  });
});

describe("target plans", () => {
  it("plans the requested number of targets and shields", () => {
    const plan = buildTargetPlan(waveConfig(4), createRng(42));
    expect(plan.targets).toHaveLength(waveConfig(4).targetCount);
    expect(plan.shields).toBe(waveConfig(4).shieldCount);
    for (const kind of plan.targets) {
      expect(["cat", "tin", "neon", "pineapple", "goldcat", "firecracker"]).toContain(kind);
    }
  });

  it("is reproducible from a seed", () => {
    const config = waveConfig(6);
    const a = buildTargetPlan(config, createRng(99));
    const b = buildTargetPlan(config, createRng(99));
    expect(a).toEqual(b);
  });

  it("keeps endless calm and generous", () => {
    const config = endlessConfig();
    expect(config.shelfSpeed).toBeLessThan(waveConfig(3).shelfSpeed);
    expect(config.targetCount).toBeGreaterThanOrEqual(9);
  });
});
