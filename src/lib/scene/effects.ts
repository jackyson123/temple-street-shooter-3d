import * as THREE from "three";
import { CORK_POOL_SIZE, POPUP_POOL_SIZE, SPARK_CAPACITY } from "../game/constants";
import { flightTimeFor, projectileAt, solveArc, type Vec3 } from "../game/physics";
import { glowSpriteTexture, scorePopupTexture, sparkTexture } from "./textures";

interface Cork {
  mesh: THREE.Mesh;
  active: boolean;
  from: Vec3;
  v0: Vec3;
  t: number;
  flight: number;
  onArrive: (() => void) | null;
}

export class CorkPool {
  private readonly corks: Cork[] = [];
  private readonly group = new THREE.Group();

  constructor(meshFactory: () => THREE.Mesh, scene: THREE.Object3D) {
    for (let i = 0; i < CORK_POOL_SIZE; i += 1) {
      const mesh = meshFactory();
      mesh.visible = false;
      mesh.castShadow = false;
      this.group.add(mesh);
      this.corks.push({ mesh, active: false, from: { x: 0, y: 0, z: 0 }, v0: { x: 0, y: 0, z: 0 }, t: 0, flight: 0.2, onArrive: null });
    }
    scene.add(this.group);
  }

  fire(from: THREE.Vector3, to: THREE.Vector3, onArrive: () => void): void {
    const cork = this.corks.find((item) => !item.active) ?? this.corks[0];
    cork.from = { x: from.x, y: from.y, z: from.z };
    const target = { x: to.x, y: to.y, z: to.z };
    cork.flight = flightTimeFor(cork.from, target);
    cork.v0 = solveArc(cork.from, target, cork.flight);
    cork.t = 0;
    cork.active = true;
    cork.onArrive = onArrive;
    cork.mesh.visible = true;
    cork.mesh.position.set(from.x, from.y, from.z);
    cork.mesh.rotation.set(0, 0, 0);
  }

  update(dt: number): void {
    for (const cork of this.corks) {
      if (!cork.active) continue;
      cork.t += dt;
      const pos = projectileAt(cork.from, cork.v0, cork.t);
      cork.mesh.position.set(pos.x, pos.y, pos.z);
      const ahead = projectileAt(cork.from, cork.v0, cork.t + 0.01);
      const dx = ahead.x - pos.x;
      const dy = ahead.y - pos.y;
      const dz = ahead.z - pos.z;
      cork.mesh.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0);
      if (cork.t >= cork.flight) {
        cork.active = false;
        cork.mesh.visible = false;
        const arrive = cork.onArrive;
        cork.onArrive = null;
        arrive?.();
      }
    }
  }

  reset(): void {
    for (const cork of this.corks) {
      cork.active = false;
      cork.onArrive = null;
      cork.mesh.visible = false;
    }
  }

  dispose(): void {
    this.group.removeFromParent();
    this.group.clear();
    this.corks.length = 0;
  }
}

export class SparkBurst {
  readonly points: THREE.Points;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly velocity: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;
  private cursor = 0;
  private readonly color = new THREE.Color();

  constructor(scene: THREE.Object3D) {
    this.positions = new Float32Array(SPARK_CAPACITY * 3);
    this.colors = new Float32Array(SPARK_CAPACITY * 3);
    this.velocity = new Float32Array(SPARK_CAPACITY * 3);
    this.life = new Float32Array(SPARK_CAPACITY);
    this.maxLife = new Float32Array(SPARK_CAPACITY);
    for (let i = 0; i < SPARK_CAPACITY; i += 1) this.positions[i * 3 + 1] = -999;
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    this.material = new THREE.PointsMaterial({
      map: sparkTexture(),
      size: 0.07,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
      toneMapped: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  burst(position: THREE.Vector3, colorHex: string, count: number, power = 1): void {
    this.color.set(colorHex);
    for (let i = 0; i < count; i += 1) {
      const index = this.cursor % SPARK_CAPACITY;
      this.cursor += 1;
      const p = index * 3;
      this.positions[p] = position.x + (Math.random() - 0.5) * 0.05;
      this.positions[p + 1] = position.y + (Math.random() - 0.5) * 0.05;
      this.positions[p + 2] = position.z + (Math.random() - 0.5) * 0.05;
      const theta = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 1.35) * power;
      const up = 0.5 + Math.random() * 1.5;
      this.velocity[p] = Math.cos(theta) * speed;
      this.velocity[p + 1] = up * power;
      this.velocity[p + 2] = Math.sin(theta) * speed * 0.7 + 0.3;
      this.colors[p] = this.color.r;
      this.colors[p + 1] = this.color.g;
      this.colors[p + 2] = this.color.b;
      this.maxLife[index] = 0.35 + Math.random() * 0.55;
      this.life[index] = this.maxLife[index];
    }
    (this.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
  }

  update(dt: number): void {
    let dirty = false;
    for (let i = 0; i < SPARK_CAPACITY; i += 1) {
      if (this.life[i] <= 0) continue;
      dirty = true;
      this.life[i] -= dt;
      const p = i * 3;
      if (this.life[i] <= 0) {
        this.positions[p + 1] = -999;
        this.colors[p] = 0;
        this.colors[p + 1] = 0;
        this.colors[p + 2] = 0;
        continue;
      }
      this.velocity[p + 1] -= 3.6 * dt;
      this.positions[p] += this.velocity[p] * dt;
      this.positions[p + 1] += this.velocity[p + 1] * dt;
      this.positions[p + 2] += this.velocity[p + 2] * dt;
      const fade = Math.max(0, this.life[i] / this.maxLife[i]);
      this.colors[p] *= 0.985;
      this.colors[p + 1] *= 0.965;
      this.colors[p + 2] *= 0.94;
      if (fade < 0.25) {
        this.colors[p] *= 0.9;
        this.colors[p + 1] *= 0.9;
        this.colors[p + 2] *= 0.9;
      }
    }
    if (dirty) {
      (this.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
      (this.geometry.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  reset(): void {
    for (let i = 0; i < SPARK_CAPACITY; i += 1) {
      this.life[i] = 0;
      this.positions[i * 3 + 1] = -999;
      this.colors[i * 3] = 0;
      this.colors[i * 3 + 1] = 0;
      this.colors[i * 3 + 2] = 0;
    }
    (this.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose(): void {
    this.points.removeFromParent();
    this.geometry.dispose();
    this.material.dispose();
  }
}

interface Popup {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  active: boolean;
  life: number;
  baseScale: number;
}

export class PopupField {
  private readonly popups: Popup[] = [];

  constructor(scene: THREE.Object3D) {
    for (let i = 0; i < POPUP_POOL_SIZE; i += 1) {
      const material = new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      sprite.scale.set(0.6, 0.3, 1);
      scene.add(sprite);
      this.popups.push({ sprite, material, active: false, life: 0, baseScale: 1 });
    }
  }

  spawn(points: number, variant: "gold" | "cyan" | "red", position: THREE.Vector3): void {
    const popup = this.popups.find((item) => !item.active) ?? this.popups[0];
    popup.active = true;
    popup.life = 0;
    popup.baseScale = variant === "gold" ? 1.15 : 0.95;
    popup.material.map = scorePopupTexture(points, variant);
    popup.material.needsUpdate = true;
    popup.material.opacity = 1;
    popup.sprite.visible = true;
    popup.sprite.position.copy(position);
    popup.sprite.position.z += 0.25;
    popup.sprite.scale.set(0.62 * popup.baseScale, 0.31 * popup.baseScale, 1);
  }

  update(dt: number): void {
    for (const popup of this.popups) {
      if (!popup.active) continue;
      popup.life += dt;
      const t = popup.life / 0.95;
      if (t >= 1) {
        popup.active = false;
        popup.sprite.visible = false;
        continue;
      }
      popup.sprite.position.y += dt * (0.55 - t * 0.2);
      const scale = popup.baseScale * (0.8 + Math.min(0.35, t * 2.4));
      popup.sprite.scale.set(0.62 * scale, 0.31 * scale, 1);
      popup.material.opacity = 1 - t * t;
    }
  }

  reset(): void {
    for (const popup of this.popups) {
      popup.active = false;
      popup.sprite.visible = false;
    }
  }

  dispose(): void {
    for (const popup of this.popups) {
      popup.sprite.removeFromParent();
      popup.material.dispose();
    }
    this.popups.length = 0;
  }
}

interface Ring {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  active: boolean;
  life: number;
  max: number;
  strength: number;
}

export class ImpactRings {
  private readonly rings: Ring[] = [];

  constructor(scene: THREE.Object3D) {
    for (let i = 0; i < 8; i += 1) {
      const material = new THREE.SpriteMaterial({
        map: glowSpriteTexture(),
        color: 0xffd27a,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const sprite = new THREE.Sprite(material);
      sprite.visible = false;
      scene.add(sprite);
      this.rings.push({ sprite, material, active: false, life: 0, max: 0.36, strength: 1 });
    }
  }

  spawn(position: THREE.Vector3, color: string, size = 1): void {
    const ring = this.rings.find((item) => !item.active) ?? this.rings[0];
    ring.active = true;
    ring.life = 0;
    ring.max = 0.32;
    ring.strength = size;
    ring.material.color.set(color);
    ring.material.opacity = 0.8;
    ring.sprite.visible = true;
    ring.sprite.position.copy(position);
    ring.sprite.scale.setScalar(0.12 * size);
  }

  update(dt: number): void {
    for (const ring of this.rings) {
      if (!ring.active) continue;
      ring.life += dt;
      const t = ring.life / ring.max;
      if (t >= 1) {
        ring.active = false;
        ring.sprite.visible = false;
        continue;
      }
      const scale = (0.12 + t * 0.55) * ring.strength;
      ring.sprite.scale.setScalar(scale);
      ring.material.opacity = 0.75 * (1 - t);
    }
  }

  reset(): void {
    for (const ring of this.rings) {
      ring.active = false;
      ring.sprite.visible = false;
    }
  }

  dispose(): void {
    for (const ring of this.rings) {
      ring.sprite.removeFromParent();
      ring.material.dispose();
    }
    this.rings.length = 0;
  }
}

export class MuzzleFlash {
  private readonly sprite: THREE.Sprite;
  private readonly material: THREE.SpriteMaterial;
  private readonly light: THREE.PointLight;
  private heat = 0;

  constructor(scene: THREE.Object3D) {
    this.material = new THREE.SpriteMaterial({
      map: glowSpriteTexture(),
      color: 0xffd08a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      opacity: 0,
    });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.scale.setScalar(0.34);
    this.sprite.visible = false;
    scene.add(this.sprite);
    this.light = new THREE.PointLight(0xffb45e, 0, 3.2, 2);
    scene.add(this.light);
  }

  flash(position: THREE.Vector3): void {
    this.heat = 1;
    this.sprite.visible = true;
    this.sprite.position.copy(position);
    this.sprite.scale.setScalar(0.3 + Math.random() * 0.1);
    this.light.position.copy(position);
    this.light.intensity = 9;
  }

  update(dt: number): void {
    if (this.heat <= 0) return;
    this.heat = Math.max(0, this.heat - dt * 9);
    this.material.opacity = this.heat * 0.9;
    this.light.intensity = this.heat * 9;
    if (this.heat <= 0.01) {
      this.sprite.visible = false;
      this.light.intensity = 0;
    }
  }

  dispose(): void {
    this.sprite.removeFromParent();
    this.material.dispose();
    this.light.removeFromParent();
  }
}
