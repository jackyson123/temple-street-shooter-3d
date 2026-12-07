export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const GRAVITY = 9.81;

/**
 * Initial velocity that carries a projectile from `from` to `to` in exactly
 * `flightTime` seconds under constant downward gravity.
 */
export function solveArc(from: Vec3, to: Vec3, flightTime: number, gravity = GRAVITY): Vec3 {
  const t = Math.max(0.04, flightTime);
  return {
    x: (to.x - from.x) / t,
    y: (to.y - from.y) / t + 0.5 * gravity * t,
    z: (to.z - from.z) / t,
  };
}

/** Position of a projectile at time `t` after launch. */
export function projectileAt(from: Vec3, v0: Vec3, t: number, gravity = GRAVITY): Vec3 {
  return {
    x: from.x + v0.x * t,
    y: from.y + v0.y * t - 0.5 * gravity * t * t,
    z: from.z + v0.z * t,
  };
}

/** Flight time grows gently with distance so near and far slots feel alike. */
export function flightTimeFor(from: Vec3, to: Vec3): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  return 0.1 + distance * 0.022;
}

export interface CircleTarget {
  id: string;
  x: number;
  y: number;
  radius: number;
  alive: boolean;
}

/** Flat hit test against the target plane. Closest circle wins. */
export function pickHit<T extends CircleTarget>(aimX: number, aimY: number, targets: readonly T[]): T | null {
  let best: T | null = null;
  let bestDistance = Infinity;
  for (const target of targets) {
    if (!target.alive) continue;
    const dx = aimX - target.x;
    const dy = aimY - target.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance <= target.radius && distance < bestDistance) {
      best = target;
      bestDistance = distance;
    }
  }
  return best;
}

export interface RectTarget {
  id: string;
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  alive: boolean;
}

/** Flat blocking test used by the metal shields. */
export function pickBlocker<T extends RectTarget>(aimX: number, aimY: number, blockers: readonly T[]): T | null {
  for (const blocker of blockers) {
    if (!blocker.alive) continue;
    if (
      Math.abs(aimX - blocker.x) <= blocker.halfWidth &&
      Math.abs(aimY - blocker.y) <= blocker.halfHeight
    ) {
      return blocker;
    }
  }
  return null;
}

export interface KnockState {
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  vz: number;
  spin: number;
  spinSpeed: number;
  age: number;
}

export function makeKnockState(x: number, y: number, z: number, seed = 0.5): KnockState {
  const dir = seed >= 0.5 ? 1 : -1;
  return {
    x,
    y,
    z,
    vy: 1.4 + seed * 0.9,
    vx: dir * (0.5 + seed * 0.6),
    vz: 0.6 + seed * 0.4,
    spin: 0,
    spinSpeed: dir * (5 + seed * 4),
    age: 0,
  };
}

export function stepKnock(state: KnockState, dt: number, gravity = GRAVITY): KnockState {
  const age = state.age + dt;
  return {
    x: state.x + state.vx * dt,
    y: Math.max(-0.4, state.y + state.vy * dt - 0.5 * gravity * dt * dt),
    z: state.z + state.vz * dt,
    vy: state.vy - gravity * dt,
    vx: state.vx,
    vz: state.vz,
    spin: state.spin + state.spinSpeed * dt,
    spinSpeed: state.spinSpeed,
    age,
  };
}

export function easeOutCubic(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const p = Math.min(1, Math.max(0, t)) - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Frame-rate independent smoothing factor. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}
