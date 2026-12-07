import { describe, expect, it } from "vitest";
import { GameEngine } from "@/lib/game/engine";
import { TIME_ATTACK_SECONDS } from "@/lib/game/constants";

function play(engine: GameEngine, steps: number, dt = 0.05): void {
  for (let i = 0; i < steps; i += 1) engine.tick(dt);
}

describe("game engine", () => {
  it("starts a run clean", () => {
    const engine = new GameEngine("time", 7);
    engine.start();
    expect(engine.status).toBe("playing");
    expect(engine.score).toBe(0);
    expect(engine.timeLeft).toBe(TIME_ATTACK_SECONDS);
    expect(engine.streak).toBe(0);
  });

  it("counts the clock down and ends the run at zero", () => {
    const engine = new GameEngine("time", 7);
    engine.start();
    play(engine, 20);
    expect(engine.timeLeft).toBeCloseTo(TIME_ATTACK_SECONDS - 1, 1);
    let timeUp = false;
    for (let i = 0; i < 700 && !timeUp; i += 1) timeUp = engine.tick(0.1).timeUp;
    expect(timeUp).toBe(true);
    expect(engine.status).toBe("over");
    expect(engine.timeLeft).toBe(0);
  });

  it("awards multipliers and resets the streak on a miss", () => {
    const engine = new GameEngine("time", 7);
    engine.start();
    expect(engine.hit("cat")?.points).toBe(100);
    expect(engine.hit("cat")?.points).toBe(100);
    const third = engine.hit("cat");
    expect(third?.streak).toBe(3);
    expect(third?.multiplier).toBe(2);
    expect(third?.points).toBe(200);
    expect(engine.score).toBe(400);
    engine.miss();
    expect(engine.streak).toBe(0);
    expect(engine.multiplier).toBe(1);
  });

  it("reaches fever at ten hits and reports it", () => {
    const engine = new GameEngine("endless", 7);
    engine.start();
    let outcome = engine.hit("tin");
    for (let i = 0; i < 9; i += 1) outcome = engine.hit("tin");
    expect(outcome?.streak).toBe(10);
    expect(outcome?.fever).toBe(true);
    expect(outcome?.multiplier).toBe(4);
    expect(engine.maxStreak).toBe(10);
  });

  it("spends ammo in wave mode and refuses a dry trigger", () => {
    const engine = new GameEngine("wave", 7);
    engine.start();
    const startingAmmo = engine.ammo;
    expect(engine.fire()).toBe(true);
    expect(engine.ammo).toBe(startingAmmo - 1);
    for (let i = 0; i < startingAmmo; i += 1) engine.fire();
    expect(engine.ammo).toBe(0);
    expect(engine.fire()).toBe(false);
    engine.tick(0.05);
    expect(engine.status).toBe("over");
  });

  it("clears a wave, waits, then starts the next one with fresh ammo", () => {
    const engine = new GameEngine("wave", 11);
    engine.start();
    let cleared = false;
    for (let i = 0; i < 40 && !cleared; i += 1) {
      cleared = engine.hit("goldcat")?.waveCleared ?? false;
    }
    expect(cleared).toBe(true);
    expect(engine.awaitingWave).toBe(true);
    const before = engine.wave;
    let waveStarted: number | null = null;
    for (let i = 0; i < 30 && waveStarted === null; i += 1) waveStarted = engine.tick(0.1).waveStarted;
    expect(waveStarted).toBe(before + 1);
    expect(engine.wave).toBe(before + 1);
    expect(engine.waveScore).toBe(0);
    expect(engine.ammo).toBe(engine.config.ammo);
  });

  it("adds firecracker bonus points without extending the streak", () => {
    const engine = new GameEngine("endless", 11);
    engine.start();
    engine.hit("cat");
    engine.hit("cat");
    const streak = engine.streak;
    const bonus = engine.addBonus(80);
    expect(bonus).toBe(80);
    expect(engine.streak).toBe(streak);
    expect(engine.score).toBe(100 + 100 + 80);
  });

  it("never runs out of ammo or time in endless mode", () => {
    const engine = new GameEngine("endless", 3);
    engine.start();
    for (let i = 0; i < 200; i += 1) engine.fire();
    play(engine, 200);
    expect(engine.status).toBe("playing");
    expect(engine.canFire()).toBe(true);
  });

  it("pauses and resumes without losing state", () => {
    const engine = new GameEngine("time", 5);
    engine.start();
    engine.hit("neon");
    const score = engine.score;
    engine.pause();
    play(engine, 100);
    expect(engine.status).toBe("paused");
    expect(engine.score).toBe(score);
    expect(engine.timeLeft).toBe(TIME_ATTACK_SECONDS);
    engine.resume();
    expect(engine.status).toBe("playing");
  });
});
