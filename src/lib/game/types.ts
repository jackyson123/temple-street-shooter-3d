export type ModeId = "time" | "wave" | "endless";

export type GameStatus = "title" | "playing" | "paused" | "over";

export type TargetKind =
  | "cat"
  | "tin"
  | "neon"
  | "pineapple"
  | "goldcat"
  | "firecracker"
  | "shield";

export type NeonWord = "香港" | "奶茶" | "好運" | "發財" | "開心" | "平安";

export interface ModeInfo {
  id: ModeId;
  zh: string;
  en: string;
  tagline: string;
  icon: "clock" | "layers" | "infinity";
}

export const MODES: ModeInfo[] = [
  {
    id: "time",
    zh: "60 秒夜市狂歡",
    en: "Time Attack",
    tagline: "60 秒內連環命中，儲 Fever 衝高分",
    icon: "clock",
  },
  {
    id: "wave",
    zh: "過關挑戰",
    en: "Wave Challenge",
    tagline: "每關有限子彈，打夠分數晉級",
    icon: "layers",
  },
  {
    id: "endless",
    zh: "無盡練習",
    en: "Endless Chill",
    tagline: "無限子彈、冇時限，慢慢練準頭",
    icon: "infinity",
  },
];

export function modeInfo(id: ModeId): ModeInfo {
  return MODES.find((m) => m.id === id) ?? MODES[0];
}

export interface TargetSpec {
  kind: TargetKind;
  score: number;
  radius: number;
  height: number;
}

export const TARGET_SPECS: Record<TargetKind, TargetSpec> = {
  cat: { kind: "cat", score: 100, radius: 0.17, height: 0.4 },
  tin: { kind: "tin", score: 80, radius: 0.16, height: 0.34 },
  neon: { kind: "neon", score: 120, radius: 0.17, height: 0.36 },
  pineapple: { kind: "pineapple", score: 150, radius: 0.17, height: 0.38 },
  goldcat: { kind: "goldcat", score: 400, radius: 0.17, height: 0.4 },
  firecracker: { kind: "firecracker", score: 60, radius: 0.15, height: 0.3 },
  shield: { kind: "shield", score: 0, radius: 0.24, height: 0.38 },
};

export const NEON_WORDS: NeonWord[] = [
  "香港",
  "奶茶",
  "好運",
  "發財",
  "開心",
  "平安",
];

export interface HudState {
  mode: ModeId;
  status: GameStatus;
  score: number;
  best: number;
  streak: number;
  maxStreak: number;
  multiplier: number;
  fever: boolean;
  timeLeft: number;
  ammo: number;
  wave: number;
  waveScore: number;
  waveTarget: number;
  hits: number;
  shots: number;
  paused: boolean;
  muted: boolean;
  waveBanner: string | null;
  bannerKind: "wave" | "fever" | "award" | "blocked" | null;
  bannerId: number;
}

export interface RunSummary {
  mode: ModeId;
  score: number;
  best: number;
  isNewBest: boolean;
  hits: number;
  shots: number;
  maxStreak: number;
  wave: number;
}
