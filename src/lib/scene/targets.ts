import * as THREE from "three";
import type { TargetKind } from "../game/types";
import { TARGET_SPECS, NEON_WORDS } from "../game/types";
import { makeKnockState, stepKnock, type KnockState } from "../game/physics";
import { ModelKit, type TargetVisual } from "./models";
import { slotXs, type SceneLayout } from "./layout";
import type { Rng } from "../game/rng";

interface Slot {
  shelf: number;
  index: number;
  x: number;
  target: ActiveTarget | null;
  respawnAt: number;
  enabled: boolean;
}

export interface ActiveTarget {
  id: string;
  kind: TargetKind;
  visual: TargetVisual;
  slot: Slot;
  alive: boolean;
  knock: KnockState | null;
  bobPhase: number;
  deathAt: number;
  released: boolean;
}

interface ShieldEntity {
  id: string;
  visual: TargetVisual;
  shelf: number;
  x: number;
  phase: number;
  alive: boolean;
}

export interface Aimable {
  id: string;
  x: number;
  y: number;
  radius: number;
  alive: boolean;
}

export interface Blocker {
  id: string;
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  alive: boolean;
}

const POOL_CAP: Record<TargetKind, number> = {
  cat: 14,
  tin: 10,
  neon: 10,
  pineapple: 8,
  goldcat: 5,
  firecracker: 8,
  shield: 5,
};

export class TargetField {
  private readonly kit: ModelKit;
  private readonly layout: SceneLayout;
  private readonly shelves: THREE.Group[];
  readonly poolRoot = new THREE.Group();
  private readonly pools = new Map<TargetKind, TargetVisual[]>();
  private readonly slots: Slot[] = [];
  private shields: ShieldEntity[] = [];
  private plan: TargetKind[] = [];
  private planIndex = 0;
  private nextId = 1;
  private rng: Rng;
  private elapsed = 0;
  private speed = 1;
  private world = new THREE.Vector3();

  constructor(kit: ModelKit, layout: SceneLayout, shelves: THREE.Group[], rng: Rng) {
    this.kit = kit;
    this.layout = layout;
    this.shelves = shelves;
    this.rng = rng;
    this.poolRoot.visible = false;
    const xs = slotXs(layout);
    for (let shelf = 0; shelf < 3; shelf += 1) {
      for (let index = 0; index < layout.slots; index += 1) {
        this.slots.push({ shelf, index, x: xs[index], target: null, respawnAt: 0, enabled: false });
      }
    }
  }

  setRng(rng: Rng): void {
    this.rng = rng;
  }

  setSpeed(speed: number): void {
    this.speed = Math.max(0.1, speed);
  }

  reset(plan: TargetKind[], shieldCount: number, speed: number): void {
    this.releaseAll();
    this.plan = plan.slice();
    this.planIndex = 0;
    this.speed = speed;
    this.elapsed = 0;
    for (const slot of this.slots) {
      slot.respawnAt = Infinity;
      slot.enabled = false;
    }
    const count = Math.min(plan.length, this.slots.length);
    const perShelf = [0, 0, 0];
    for (let i = 0; i < count; i += 1) perShelf[i % 3] += 1;
    const used: Slot[] = [];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const shelfSlots = this.slots.filter((slot) => slot.shelf === shelf);
      for (let i = shelfSlots.length - 1; i > 0; i -= 1) {
        const j = Math.floor(this.rng() * (i + 1));
        [shelfSlots[i], shelfSlots[j]] = [shelfSlots[j], shelfSlots[i]];
      }
      for (let i = 0; i < perShelf[shelf]; i += 1) {
        shelfSlots[i].enabled = true;
        this.spawn(shelfSlots[i], this.nextKind());
        used.push(shelfSlots[i]);
      }
    }
    this.setupShields(shieldCount, used);
  }

  private nextKind(): TargetKind {
    if (this.plan.length === 0) return "cat";
    const kind = this.plan[this.planIndex % this.plan.length];
    this.planIndex += 1;
    return kind || "cat";
  }

  private acquire(kind: TargetKind, word?: string): TargetVisual {
    const pool = this.pools.get(kind) ?? [];
    this.pools.set(kind, pool);
    const free = pool.find((item) => !item.group.visible || item.group.parent === this.poolRoot);
    if (free) return free;
    if (pool.length >= POOL_CAP[kind]) {
      const oldest = pool[0];
      if (oldest) return oldest;
    }
    const made = this.build(kind, word);
    pool.push(made);
    return made;
  }

  private build(kind: TargetKind, word?: string): TargetVisual {
    switch (kind) {
      case "cat":
        return this.kit.luckyCat(false);
      case "goldcat":
        return this.kit.luckyCat(true);
      case "tin":
        return this.kit.milkTin();
      case "neon":
        return this.kit.neonTile(word ?? NEON_WORDS[0]);
      case "pineapple":
        return this.kit.pineappleTarget();
      case "firecracker":
        return this.kit.firecracker();
      case "shield":
      default:
        return this.kit.shield();
    }
  }

  private spawn(slot: Slot, kind: TargetKind): void {
    const word = kind === "neon" ? NEON_WORDS[Math.floor(this.rng() * NEON_WORDS.length)] : undefined;
    let visual = this.acquire(kind, word);
    if (kind === "neon" && word && visual.group.userData.word !== word) {
      // Neon tiles carry painted words; rebuild when the pooled tile says something else.
      const pool = this.pools.get("neon") ?? [];
      const exact = pool.find((item) => item.group.userData.word === word && (item.group.parent === this.poolRoot || !item.group.visible));
      if (exact) {
        visual = exact;
      } else if (pool.length < POOL_CAP.neon) {
        const made = this.build("neon", word);
        pool.push(made);
        this.pools.set("neon", pool);
        visual = made;
      }
    }
    visual.group.userData.word = word;
    visual.group.visible = true;
    visual.group.position.set(slot.x, 0, 0);
    visual.group.rotation.set(0, (this.rng() - 0.5) * 0.25, 0);
    visual.group.scale.setScalar(this.layout.targetScale);
    this.shelves[slot.shelf].add(visual.group);
    const target: ActiveTarget = {
      id: `t${this.nextId++}`,
      kind,
      visual,
      slot,
      alive: true,
      knock: null,
      bobPhase: this.rng() * Math.PI * 2,
      deathAt: 0,
      released: false,
    };
    visual.group.userData.targetId = target.id;
    slot.target = target;
  }

  private setupShields(count: number, candidates: Slot[]): void {
    for (const existing of this.shields) this.releaseVisual(existing.visual);
    this.shields = [];
    if (count <= 0) return;
    const used = new Set<number>();
    for (let i = 0; i < count; i += 1) {
      let pick: Slot | undefined;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const candidate = candidates[Math.floor(this.rng() * candidates.length)];
        if (candidate && !used.has(candidate.index + candidate.shelf * 10)) {
          pick = candidate;
          break;
        }
      }
      if (!pick) continue;
      used.add(pick.index + pick.shelf * 10);
      const visual = this.acquire("shield");
      visual.group.visible = true;
      visual.group.position.set(pick.x, 0.02, 0.19);
      visual.group.rotation.set(0, 0, 0);
      visual.group.scale.setScalar(this.layout.targetScale * 1.02);
      this.shelves[pick.shelf].add(visual.group);
      this.shields.push({
        id: `s${this.nextId++}`,
        visual,
        shelf: pick.shelf,
        x: pick.x,
        phase: this.rng() * Math.PI * 2,
        alive: true,
      });
      visual.group.userData.shieldId = this.shields[this.shields.length - 1].id;
      delete visual.group.userData.targetId;
    }
  }

  private releaseVisual(visual: TargetVisual): void {
    visual.group.visible = false;
    visual.group.userData.targetId = undefined;
    visual.group.userData.shieldId = undefined;
    this.poolRoot.add(visual.group);
  }

  private releaseAll(): void {
    for (const slot of this.slots) {
      if (slot.target) {
        this.releaseVisual(slot.target.visual);
        slot.target = null;
      }
    }
    for (const shield of this.shields) this.releaseVisual(shield.visual);
    this.shields = [];
  }

  update(dt: number): void {
    this.elapsed += dt;
    const amp = Math.min(0.34, this.layout.shelfLength * 0.09);
    for (let i = 0; i < this.shelves.length; i += 1) {
      const shelf = this.shelves[i];
      const dir = i % 2 === 0 ? 1 : -1;
      shelf.position.x = Math.sin(this.elapsed * this.speed * (0.9 + i * 0.12) + i * 1.7) * amp * dir;
      shelf.position.y = this.layout.shelfYs[i] + Math.sin(this.elapsed * 1.4 + i) * 0.004;
    }

    for (const slot of this.slots) {
      const target = slot.target;
      if (target && target.alive) {
        const bob = Math.sin(this.elapsed * 2.2 + target.bobPhase) * 0.008;
        target.visual.group.position.y = bob;
        if (target.kind === "cat" || target.kind === "goldcat") {
          target.visual.group.rotation.y = Math.sin(this.elapsed * 1.6 + target.bobPhase) * 0.18;
        }
        if (target.visual.glow) {
          const pulse = 0.75 + Math.sin(this.elapsed * 3 + target.bobPhase) * 0.25;
          target.visual.glow.scale.setScalar(
            (target.kind === "goldcat" ? 0.72 : target.kind === "neon" ? 0.68 : 0.42) * (0.9 + pulse * 0.2),
          );
        }
      }
      if (target && !target.alive) {
        if (target.knock) {
          target.knock = stepKnock(target.knock, dt);
          target.visual.group.position.set(target.slot.x + target.knock.x, target.knock.y, target.knock.z);
          target.visual.group.rotation.z = target.knock.spin;
          target.visual.group.rotation.x = target.knock.spin * 0.6;
          if (target.knock.age > 1.05 && !target.released) {
            target.released = true;
            this.releaseVisual(target.visual);
            slot.target = null;
            if (slot.enabled) slot.respawnAt = this.elapsed + 0.5 + this.rng() * 0.55;
          }
        }
      }
      if (!slot.target && slot.enabled && this.elapsed >= slot.respawnAt && this.plan.length > 0) {
        this.spawn(slot, this.nextKind());
      }
    }

    for (const shield of this.shields) {
      if (!shield.alive) continue;
      shield.visual.group.position.y = 0.02 + Math.sin(this.elapsed * 1.3 + shield.phase) * 0.09;
      shield.visual.group.rotation.z = Math.sin(this.elapsed * 0.9 + shield.phase) * 0.04;
    }

  }

  getAimables(): Aimable[] {
    const out: Aimable[] = [];
    for (const slot of this.slots) {
      const target = slot.target;
      if (!target || !target.alive) continue;
      target.visual.group.getWorldPosition(this.world);
      const spec = TARGET_SPECS[target.kind];
      out.push({
        id: target.id,
        x: this.world.x,
        y: this.world.y + spec.height * 0.5 * this.layout.targetScale,
        radius: spec.radius * this.layout.targetScale,
        alive: true,
      });
    }
    return out;
  }

  getBlockers(): Blocker[] {
    const out: Blocker[] = [];
    for (const shield of this.shields) {
      if (!shield.alive) continue;
      shield.visual.group.getWorldPosition(this.world);
      out.push({
        id: shield.id,
        x: this.world.x,
        y: this.world.y + 0.2 * this.layout.targetScale,
        halfWidth: 0.235 * this.layout.targetScale,
        halfHeight: 0.19 * this.layout.targetScale,
        alive: true,
      });
    }
    return out;
  }

  findById(id: string): ActiveTarget | null {
    for (const slot of this.slots) {
      if (slot.target?.id === id) return slot.target;
    }
    return null;
  }

  findShield(id: string): ShieldEntity | null {
    return this.shields.find((shield) => shield.id === id) ?? null;
  }

  /** Start a knock-off animation; the slot refills after a short pause. */
  kill(id: string): ActiveTarget | null {
    const target = this.findById(id);
    if (!target || !target.alive) return null;
    target.alive = false;
    target.deathAt = this.elapsed;
    const seed = this.rng();
    target.knock = makeKnockState(0, Math.max(0.02, target.visual.group.position.y + 0.14), 0.1, seed);
    return target;
  }

  shieldPing(id: string): void {
    const shield = this.findShield(id);
    if (!shield) return;
    shield.phase += 0.9;
  }

  nearest(origin: THREE.Vector3, radius: number, limit: number): ActiveTarget[] {
    const scored: Array<{ target: ActiveTarget; distance: number }> = [];
    for (const slot of this.slots) {
      const target = slot.target;
      if (!target || !target.alive) continue;
      target.visual.group.getWorldPosition(this.world);
      const dx = this.world.x - origin.x;
      const dy = this.world.y + 0.15 - origin.y;
      const dz = this.world.z - origin.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance <= radius) scored.push({ target, distance });
    }
    scored.sort((a, b) => a.distance - b.distance);
    return scored.slice(0, limit).map((item) => item.target);
  }

  get aliveCount(): number {
    let count = 0;
    for (const slot of this.slots) if (slot.target?.alive) count += 1;
    return count;
  }

  getShieldCount(): number {
    return this.shields.length;
  }

  clear(): void {
    this.releaseAll();
  }

  dispose(): void {
    this.releaseAll();
    for (const pool of this.pools.values()) {
      for (const visual of pool) {
        visual.group.removeFromParent();
      }
    }
    this.pools.clear();
    this.poolRoot.clear();
  }
}
