import { describe, expect, it } from "vitest";
import {
  flightTimeFor,
  makeKnockState,
  pickBlocker,
  pickHit,
  projectileAt,
  solveArc,
  stepKnock,
  type CircleTarget,
} from "@/lib/game/physics";

describe("ballistic arc", () => {
  it("lands on the aim point after the flight time", () => {
    const from = { x: 0.1, y: 1.1, z: 1.6 };
    const to = { x: 1.2, y: 2.2, z: 0 };
    const flight = 0.24;
    const v0 = solveArc(from, to, flight);
    const end = projectileAt(from, v0, flight);
    expect(end.x).toBeCloseTo(to.x, 5);
    expect(end.y).toBeCloseTo(to.y, 5);
    expect(end.z).toBeCloseTo(to.z, 5);
  });

  it("rises above the straight line halfway through", () => {
    const from = { x: 0, y: 1, z: 2 };
    const to = { x: 0, y: 1, z: 0 };
    const flight = 0.3;
    const v0 = solveArc(from, to, flight);
    const mid = projectileAt(from, v0, flight / 2);
    expect(mid.y).toBeGreaterThan(1);
  });

  it("takes longer for farther targets", () => {
    const from = { x: 0, y: 1, z: 2 };
    const near = flightTimeFor(from, { x: 0, y: 1.4, z: 0 });
    const far = flightTimeFor(from, { x: 2.5, y: 2.3, z: 0 });
    expect(far).toBeGreaterThan(near);
  });
});

describe("hit tests", () => {
  const targets: CircleTarget[] = [
    { id: "a", x: 0, y: 1.5, radius: 0.2, alive: true },
    { id: "b", x: 1, y: 1.5, radius: 0.2, alive: true },
    { id: "c", x: 0.05, y: 1.5, radius: 0.2, alive: false },
  ];

  it("picks the nearest live circle under the aim", () => {
    expect(pickHit(0.05, 1.52, targets)?.id).toBe("a");
    expect(pickHit(1.1, 1.5, targets)?.id).toBe("b");
  });

  it("misses outside every radius and ignores dead targets", () => {
    expect(pickHit(0.05, 1.5, [{ ...targets[2], alive: true }])?.id).toBe("c");
    expect(pickHit(0.5, 1.5, targets)).toBeNull();
    expect(pickHit(0.4, 2.5, targets)).toBeNull();
  });

  it("sticks to the blocker rectangle", () => {
    const blockers = [{ id: "s", x: 0.4, y: 1.8, halfWidth: 0.2, halfHeight: 0.15, alive: true }];
    expect(pickBlocker(0.4, 1.8, blockers)?.id).toBe("s");
    expect(pickBlocker(0.61, 1.8, blockers)).toBeNull();
    expect(pickBlocker(0.4, 1.4, blockers)).toBeNull();
  });
});

describe("knock-off motion", () => {
  it("falls under gravity and spins", () => {
    let state = makeKnockState(0, 0.2, 0, 0.8);
    for (let i = 0; i < 30; i += 1) state = stepKnock(state, 1 / 60);
    expect(state.y).toBeLessThan(0.5);
    expect(state.spin).not.toBe(0);
    expect(state.age).toBeCloseTo(0.5, 2);
  });
});
