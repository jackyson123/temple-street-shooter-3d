import type { ModeId } from "./types";
import { STORAGE_KEY } from "./constants";

export type BestScores = Record<ModeId, number>;

export const EMPTY_BESTS: BestScores = { time: 0, wave: 0, endless: 0 };

function isMode(value: string): value is ModeId {
  return value === "time" || value === "wave" || value === "endless";
}

function sanitizeScore(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(9_999_999, Math.floor(value));
}

export function parseBests(raw: string | null): BestScores {
  if (!raw) return { ...EMPTY_BESTS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...EMPTY_BESTS };
    const source = parsed as Record<string, unknown>;
    const nested = source.bests && typeof source.bests === "object" ? (source.bests as Record<string, unknown>) : source;
    const out: BestScores = { ...EMPTY_BESTS };
    for (const [key, value] of Object.entries(nested)) {
      if (isMode(key)) out[key] = sanitizeScore(value);
    }
    return out;
  } catch {
    return { ...EMPTY_BESTS };
  }
}

export function loadBests(storage?: Storage): BestScores {
  if (!storage && typeof window === "undefined") return { ...EMPTY_BESTS };
  try {
    const target = storage ?? window.localStorage;
    return parseBests(target.getItem(STORAGE_KEY));
  } catch {
    return { ...EMPTY_BESTS };
  }
}

export function saveBest(mode: ModeId, score: number, storage?: Storage): BestScores {
  const bests = loadBests(storage);
  const next = { ...bests, [mode]: Math.max(bests[mode], sanitizeScore(score)) };
  try {
    const target = storage ?? window.localStorage;
    target.setItem(STORAGE_KEY, JSON.stringify({ version: 1, bests: next }));
  } catch {
    // A full or blocked storage must never break a run.
  }
  return next;
}
