import type { ModeId } from "./types";

export const STORAGE_KEY = "temple-street-shooter-3d:v1";

export const TIME_ATTACK_SECONDS = 60;
export const FEVER_THRESHOLD = 10;
export const FEVER_MULTIPLIER = 4;

/** Streak needed before each multiplier takes over. */
export const COMBO_TIERS = [
  { min: FEVER_THRESHOLD, multiplier: FEVER_MULTIPLIER, label: "FEVER" },
  { min: 6, multiplier: 3, label: "×3" },
  { min: 3, multiplier: 2, label: "×2" },
  { min: 0, multiplier: 1, label: "×1" },
] as const;

export function multiplierFor(streak: number): number {
  for (const tier of COMBO_TIERS) {
    if (streak >= tier.min) return tier.multiplier;
  }
  return 1;
}

export function comboLabelFor(streak: number): string {
  for (const tier of COMBO_TIERS) {
    if (streak >= tier.min) return tier.label;
  }
  return "×1";
}

export const MODE_LABELS: Record<ModeId, { zh: string; en: string }> = {
  time: { zh: "夜市狂歡", en: "TIME ATTACK" },
  wave: { zh: "過關挑戰", en: "WAVE CHALLENGE" },
  endless: { zh: "無盡練習", en: "ENDLESS CHILL" },
};

export const SCORE_POPUP_LIFETIME = 0.95;
export const CORK_POOL_SIZE = 24;
export const SPARK_CAPACITY = 480;
export const POPUP_POOL_SIZE = 18;
