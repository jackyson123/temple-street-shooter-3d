import type { GameStatus, ModeId, RunSummary, TargetKind } from "./types";
import { TARGET_SPECS } from "./types";
import {
  FEVER_THRESHOLD,
  TIME_ATTACK_SECONDS,
  multiplierFor,
} from "./constants";
import { createRng, type Rng } from "./rng";
import { buildTargetPlan, timeAttackConfig, waveConfig, endlessConfig, type WaveConfig } from "./waves";

export interface HitOutcome {
  points: number;
  multiplier: number;
  streak: number;
  fever: boolean;
  waveCleared: boolean;
  wave: number;
}

export interface EngineTick {
  waveStarted: number | null;
  timeUp: boolean;
}

const WAVE_CLEAR_DELAY = 2.0;

export class GameEngine {
  mode: ModeId;
  status: GameStatus = "title";
  score = 0;
  streak = 0;
  maxStreak = 0;
  hits = 0;
  shots = 0;
  timeLeft = TIME_ATTACK_SECONDS;
  wave = 1;
  waveScore = 0;
  ammo = 0;
  config: WaveConfig;
  private readonly rng: Rng;
  private clearTimer = 0;
  private pendingWave = false;

  constructor(mode: ModeId = "time", seed = 20241207) {
    this.mode = mode;
    this.rng = createRng(seed);
    this.config = this.configFor(mode, 0);
    this.ammo = this.config.ammo;
  }

  private configFor(mode: ModeId, elapsed: number): WaveConfig {
    if (mode === "wave") return waveConfig(this.wave);
    if (mode === "endless") return endlessConfig();
    return timeAttackConfig(elapsed);
  }

  setMode(mode: ModeId): void {
    this.mode = mode;
    this.wave = 1;
    this.config = this.configFor(mode, 0);
    this.ammo = this.config.ammo;
  }

  start(): void {
    this.status = "playing";
    this.score = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.hits = 0;
    this.shots = 0;
    this.timeLeft = TIME_ATTACK_SECONDS;
    this.wave = 1;
    this.waveScore = 0;
    this.pendingWave = false;
    this.clearTimer = 0;
    this.config = this.configFor(this.mode, 0);
    this.wave = this.config.wave;
    this.waveTarget(this.config);
    this.ammo = this.config.ammo;
  }

  private waveTarget(config: WaveConfig): void {
    this.waveScore = 0;
    this.config = config;
  }

  pause(): void {
    if (this.status === "playing") this.status = "paused";
  }

  resume(): void {
    if (this.status === "paused") this.status = "playing";
  }

  get running(): boolean {
    return this.status === "playing";
  }

  get multiplier(): number {
    return multiplierFor(this.streak);
  }

  get fever(): boolean {
    return this.streak >= FEVER_THRESHOLD;
  }

  get awaitingWave(): boolean {
    return this.pendingWave;
  }

  /** Wave challenge spends ammo; the other modes never run dry. */
  canFire(): boolean {
    if (this.status !== "playing") return false;
    if (this.mode !== "wave") return true;
    return this.ammo > 0 && !this.pendingWave;
  }

  /** Register the trigger pull. Returns false when nothing could be fired. */
  fire(): boolean {
    if (!this.canFire()) return false;
    this.shots += 1;
    if (this.mode === "wave") this.ammo = Math.max(0, this.ammo - 1);
    return true;
  }

  get remainingAmmo(): number {
    return this.mode === "wave" ? this.ammo : Infinity;
  }

  hit(kind: TargetKind): HitOutcome | null {
    if (this.status !== "playing") return null;
    const spec = TARGET_SPECS[kind];
    this.streak += 1;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    this.hits += 1;
    const multiplier = multiplierFor(this.streak);
    const points = spec.score * multiplier;
    this.score += points;
    this.waveScore += points;
    let waveCleared = false;
    if (this.mode === "wave" && !this.pendingWave && this.waveScore >= this.config.targetScore) {
      this.pendingWave = true;
      this.clearTimer = WAVE_CLEAR_DELAY;
      waveCleared = true;
    }
    return {
      points,
      multiplier,
      streak: this.streak,
      fever: this.streak >= FEVER_THRESHOLD,
      waveCleared,
      wave: this.wave,
    };
  }

  /** Extra points from a firecracker blast; does not extend the streak. */
  addBonus(baseScore: number): number {
    if (this.status !== "playing") return 0;
    const points = Math.max(0, Math.round(baseScore)) * multiplierFor(this.streak);
    this.score += points;
    this.waveScore += points;
    if (this.mode === "wave" && !this.pendingWave && this.waveScore >= this.config.targetScore) {
      this.pendingWave = true;
      this.clearTimer = WAVE_CLEAR_DELAY;
    }
    return points;
  }

  miss(): void {
    if (this.status !== "playing") return;
    this.streak = 0;
  }

  /** A shield swallows the cork and breaks the streak with no score. */
  shieldHit(): void {
    if (this.status !== "playing") return;
    this.streak = 0;
  }

  tick(dt: number): EngineTick {
    const result: EngineTick = { waveStarted: null, timeUp: false };
    if (this.status !== "playing") return result;
    const step = Math.min(0.1, Math.max(0, dt));
    if (this.mode === "time") {
      this.timeLeft = Math.max(0, this.timeLeft - step);
      this.config = timeAttackConfig(TIME_ATTACK_SECONDS - this.timeLeft);
      if (this.timeLeft <= 0) {
        this.status = "over";
        result.timeUp = true;
        return result;
      }
    }
    if (this.pendingWave) {
      this.clearTimer -= step;
      if (this.clearTimer <= 0) {
        this.wave += 1;
        this.config = waveConfig(this.wave);
        this.waveScore = 0;
        this.ammo = this.config.ammo;
        this.pendingWave = false;
        result.waveStarted = this.wave;
      }
    }
    if (this.mode === "wave" && !this.pendingWave && this.ammo <= 0) {
      // Out of corks and short of the target score ends the run.
      this.status = "over";
    }
    return result;
  }

  finishRun(): void {
    if (this.status !== "over") this.status = "over";
  }

  planTargets(): { targets: TargetKind[]; shields: number } {
    return buildTargetPlan(this.config, this.rng);
  }

  summary(best: number, isNewBest: boolean): RunSummary {
    return {
      mode: this.mode,
      score: this.score,
      best,
      isNewBest,
      hits: this.hits,
      shots: this.shots,
      maxStreak: this.maxStreak,
      wave: this.wave,
    };
  }
}
