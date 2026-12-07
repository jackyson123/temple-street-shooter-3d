import type { TargetKind } from "./types";
import type { Rng } from "./rng";
import { shuffle } from "./rng";
import { clamp } from "./physics";

export interface WaveConfig {
  wave: number;
  targetScore: number;
  ammo: number;
  shelfSpeed: number;
  targetCount: number;
  shieldCount: number;
  goldChance: number;
  firecrackerChance: number;
  pineappleChance: number;
}

/** Wave challenge tuning: reach the target score before the ammo runs out. */
export function waveConfig(wave: number): WaveConfig {
  const n = Math.max(1, Math.floor(wave));
  return {
    wave: n,
    targetScore: Math.round(650 + (n - 1) * 420 + Math.pow(n - 1, 1.35) * 60),
    ammo: Math.round(11 + n * 0.9),
    shelfSpeed: clamp(0.9 + (n - 1) * 0.14, 0.9, 2.4),
    targetCount: Math.min(15, 10 + Math.floor((n - 1) / 2)),
    shieldCount: n >= 2 ? Math.min(4, Math.floor((n - 1) / 1.5) + 1) : 0,
    goldChance: Math.min(0.18, 0.025 + n * 0.018),
    firecrackerChance: Math.min(0.22, 0.04 + n * 0.02),
    pineappleChance: 0.16,
  };
}

/** Shelf speed in time attack ramps up as the clock runs down. */
export function timeAttackShelfSpeed(elapsed: number): number {
  return clamp(1 + (elapsed / 60) * 0.75, 1, 1.75);
}

const BASE_BAG: TargetKind[] = [
  "cat",
  "cat",
  "cat",
  "tin",
  "tin",
  "neon",
  "neon",
  "neon",
  "pineapple",
];

/**
 * Build the set of targets that occupy the shelves. Shields are returned
 * separately because they hang in front of a slot instead of taking one.
 */
export function buildTargetPlan(
  config: Pick<WaveConfig, "targetCount" | "shieldCount" | "goldChance" | "firecrackerChance" | "pineappleChance">,
  rng: Rng,
): { targets: TargetKind[]; shields: number } {
  const bag: TargetKind[] = [];
  const count = Math.max(1, config.targetCount);
  let pineapples = 0;
  for (let i = 0; i < count; i += 1) {
    const roll = rng();
    if (roll < config.goldChance) {
      bag.push("goldcat");
    } else if (roll < config.goldChance + config.firecrackerChance) {
      bag.push("firecracker");
    } else if (roll < config.goldChance + config.firecrackerChance + config.pineappleChance && pineapples < 2) {
      pineapples += 1;
      bag.push("pineapple");
    } else {
      const base = BASE_BAG[Math.floor(rng() * BASE_BAG.length)];
      bag.push(base === "pineapple" ? "cat" : base);
    }
  }
  return { targets: shuffle(rng, bag), shields: Math.max(0, Math.floor(config.shieldCount)) };
}

/** Endless mode keeps a calm, generous shelf. */
export function endlessConfig(): WaveConfig {
  return {
    wave: 1,
    targetScore: 0,
    ammo: 0,
    shelfSpeed: 0.85,
    targetCount: 15,
    shieldCount: 1,
    goldChance: 0.07,
    firecrackerChance: 0.06,
    pineappleChance: 0.2,
  };
}

/** Time attack keeps the same shelf, with the wave number showing the heat level. */
export function timeAttackConfig(elapsed: number): WaveConfig {
  return {
    wave: 1,
    targetScore: 0,
    ammo: 0,
    shelfSpeed: timeAttackShelfSpeed(elapsed),
    targetCount: 18,
    shieldCount: 1,
    goldChance: 0.06,
    firecrackerChance: 0.06,
    pineappleChance: 0.18,
  };
}
