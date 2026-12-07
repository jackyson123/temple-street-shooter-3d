import * as THREE from "three";
import type { TargetKind } from "../game/types";
import {
  glowSpriteTexture,
  hazardTexture,
  neonTileTexture,
  neonWordColor,
  pineappleTexture,
  priceTagTexture,
  tinLabelTexture,
  woodTexture,
} from "./textures";

interface SharedGeo {
  box: THREE.BoxGeometry;
  sphere: THREE.SphereGeometry;
  sphereLo: THREE.SphereGeometry;
  cyl: THREE.CylinderGeometry;
  cylOpen: THREE.CylinderGeometry;
  cone: THREE.ConeGeometry;
  plane: THREE.PlaneGeometry;
  torus: THREE.TorusGeometry;
}

function makeGeo(): SharedGeo {
  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    sphere: new THREE.SphereGeometry(1, 24, 18),
    sphereLo: new THREE.SphereGeometry(1, 12, 9),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 28),
    cylOpen: new THREE.CylinderGeometry(1, 1, 1, 28, 1, true),
    cone: new THREE.ConeGeometry(1, 1, 20),
    plane: new THREE.PlaneGeometry(1, 1),
    torus: new THREE.TorusGeometry(1, 0.06, 8, 28),
  };
}

export interface TargetVisual {
  group: THREE.Group;
  kind: TargetKind;
  glow: THREE.Sprite | null;
}

const GOLD = 0xd8a33a;

export class ModelKit {
  readonly geo: SharedGeo;
  readonly wood: THREE.MeshStandardMaterial;
  readonly woodDark: THREE.MeshStandardMaterial;
  readonly woodLight: THREE.MeshStandardMaterial;
  readonly cream: THREE.MeshStandardMaterial;
  readonly ceramic: THREE.MeshStandardMaterial;
  readonly red: THREE.MeshStandardMaterial;
  readonly gold: THREE.MeshStandardMaterial;
  readonly goldBright: THREE.MeshStandardMaterial;
  readonly black: THREE.MeshStandardMaterial;
  readonly metal: THREE.MeshStandardMaterial;
  readonly gunMetal: THREE.MeshStandardMaterial;
  readonly cork: THREE.MeshStandardMaterial;
  readonly pink: THREE.MeshStandardMaterial;
  readonly leaf: THREE.MeshStandardMaterial;
  readonly pineapple: THREE.MeshStandardMaterial;
  readonly tin: THREE.MeshStandardMaterial;
  readonly tinLabel: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshStandardMaterial;
  readonly shieldFace: THREE.MeshStandardMaterial;
  readonly hazard: THREE.MeshStandardMaterial;
  readonly bulb: THREE.MeshStandardMaterial;
  readonly strip: THREE.MeshStandardMaterial;
  readonly brass: THREE.MeshStandardMaterial;
  readonly neon: Map<string, THREE.MeshBasicMaterial>;
  private glowMaterials: Map<string, THREE.SpriteMaterial>;
  private readonly owned: Array<THREE.Material | THREE.BufferGeometry>;

  constructor() {
    const geo = makeGeo();
    this.geo = geo;

    const woodMap = woodTexture();
    this.wood = new THREE.MeshStandardMaterial({ color: 0xa9743f, map: woodMap, roughness: 0.82, metalness: 0.02 });
    this.woodDark = new THREE.MeshStandardMaterial({ color: 0x5a3a22, map: woodMap, roughness: 0.9, metalness: 0.02 });
    this.woodLight = new THREE.MeshStandardMaterial({ color: 0xd0a06a, map: woodMap, roughness: 0.78 });
    this.cream = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.85 });
    this.ceramic = new THREE.MeshStandardMaterial({ color: 0xf3ede1, roughness: 0.28, metalness: 0.02 });
    this.red = new THREE.MeshStandardMaterial({ color: 0xb0202a, roughness: 0.42, metalness: 0.05 });
    this.gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 0.92 });
    this.goldBright = new THREE.MeshStandardMaterial({
      color: 0xffc94d,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0x5a3200,
      emissiveIntensity: 0.5,
    });
    this.black = new THREE.MeshStandardMaterial({ color: 0x141110, roughness: 0.7 });
    this.metal = new THREE.MeshStandardMaterial({ color: 0x8a8f95, roughness: 0.35, metalness: 0.95 });
    this.gunMetal = new THREE.MeshStandardMaterial({ color: 0x6b7278, roughness: 0.3, metalness: 0.92 });
    this.cork = new THREE.MeshStandardMaterial({ color: 0xc9a06a, roughness: 0.95 });
    this.pink = new THREE.MeshStandardMaterial({ color: 0xe08a8a, roughness: 0.6 });
    this.leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.7 });
    this.pineapple = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pineappleTexture(),
      roughness: 0.55,
      metalness: 0.05,
    });
    this.tin = new THREE.MeshStandardMaterial({ color: 0xd8d3c6, roughness: 0.32, metalness: 0.75 });
    this.tinLabel = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tinLabelTexture(), roughness: 0.55 });
    this.glass = new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.12, metalness: 0.4 });
    this.shieldFace = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.38, metalness: 0.9 });
    this.hazard = new THREE.MeshStandardMaterial({ color: 0xffffff, map: hazardTexture(), roughness: 0.6 });
    this.bulb = new THREE.MeshStandardMaterial({
      color: 0xffcf8f,
      emissive: 0xff9d45,
      emissiveIntensity: 1.7,
      roughness: 0.4,
    });
    this.strip = new THREE.MeshStandardMaterial({
      color: 0x4a2208,
      emissive: 0xff8a2e,
      emissiveIntensity: 0.85,
      roughness: 0.5,
    });
    this.brass = new THREE.MeshStandardMaterial({
      color: 0xc79a4a,
      roughness: 0.3,
      metalness: 0.9,
    });

    this.neon = new Map();
    this.glowMaterials = new Map();

    this.owned = [
      geo.box,
      geo.sphere,
      geo.sphereLo,
      geo.cyl,
      geo.cylOpen,
      geo.cone,
      geo.plane,
      geo.torus,
      this.wood,
      this.woodDark,
      this.woodLight,
      this.cream,
      this.ceramic,
      this.red,
      this.gold,
      this.goldBright,
      this.black,
      this.metal,
      this.gunMetal,
      this.cork,
      this.pink,
      this.leaf,
      this.pineapple,
      this.tin,
      this.tinLabel,
      this.glass,
      this.shieldFace,
      this.hazard,
      this.bulb,
      this.strip,
      this.brass,
    ];
  }

  neonMaterial(word: string): THREE.MeshBasicMaterial {
    const found = this.neon.get(word);
    if (found) return found;
    const map = neonTileTexture(word);
    const made = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      toneMapped: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.neon.set(word, made);
    this.owned.push(made);
    return made;
  }

  glowMaterial(color: string): THREE.SpriteMaterial {
    const found = this.glowMaterials.get(color);
    if (found) return found;
    const made = new THREE.SpriteMaterial({
      map: glowSpriteTexture(),
      color: new THREE.Color(color),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.glowMaterials.set(color, made);
    this.owned.push(made);
    return made;
  }

  private part(
    parent: THREE.Group,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    scale: [number, number, number],
    position: [number, number, number],
    rotation?: [number, number, number],
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.position.set(position[0], position[1], position[2]);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /* ---------------------------------------------------------------- */
  /* Targets                                                          */
  /* ---------------------------------------------------------------- */

  luckyCat(golden = false): TargetVisual {
    const group = new THREE.Group();
    const bodyMat = golden ? this.goldBright : this.ceramic;
    const trimMat = golden ? this.gold : this.red;
    const coinMat = golden ? this.goldBright : this.gold;

    this.part(group, this.geo.box, this.woodDark, [0.19, 0.032, 0.15], [0, 0.016, 0]);
    this.part(group, this.geo.box, this.gold, [0.17, 0.014, 0.02], [0, 0.004, 0.07]);
    // Pear-shaped body, head a little wider, so the silhouette reads as a cat.
    this.part(group, this.geo.sphere, bodyMat, [0.088, 0.1, 0.078], [0, 0.125, 0]);
    this.part(group, this.geo.sphere, bodyMat, [0.062, 0.05, 0.055], [0, 0.205, 0]);
    this.part(group, this.geo.sphere, bodyMat, [0.098, 0.092, 0.086], [0, 0.282, 0.008]);
    // Ears, sitting proud of the head with pink inners.
    this.part(group, this.geo.cone, bodyMat, [0.046, 0.085, 0.032], [-0.064, 0.362, 0.002], [0, 0, 0.26]);
    this.part(group, this.geo.cone, bodyMat, [0.046, 0.085, 0.032], [0.064, 0.362, 0.002], [0, 0, -0.26]);
    this.part(group, this.geo.cone, this.pink, [0.026, 0.052, 0.014], [-0.064, 0.366, 0.028], [0, 0, 0.26]);
    this.part(group, this.geo.cone, this.pink, [0.026, 0.052, 0.014], [0.064, 0.366, 0.028], [0, 0, -0.26]);
    // Face.
    this.part(group, this.geo.sphereLo, this.black, [0.015, 0.018, 0.01], [-0.036, 0.298, 0.081]);
    this.part(group, this.geo.sphereLo, this.black, [0.015, 0.018, 0.01], [0.036, 0.298, 0.081]);
    this.part(group, this.geo.sphereLo, this.ceramic, [0.005, 0.006, 0.004], [-0.033, 0.303, 0.09]);
    this.part(group, this.geo.sphereLo, this.ceramic, [0.005, 0.006, 0.004], [0.039, 0.303, 0.09]);
    this.part(group, this.geo.sphereLo, this.pink, [0.013, 0.009, 0.007], [0, 0.274, 0.087]);
    // Whiskers.
    for (const y of [0.276, 0.264]) {
      this.part(group, this.geo.cyl, this.black, [0.0016, 0.075, 0.0016], [-0.052, y, 0.09], [0, 0, Math.PI / 2 - 0.2]);
      this.part(group, this.geo.cyl, this.black, [0.0016, 0.075, 0.0016], [0.052, y, 0.09], [0, 0, Math.PI / 2 + 0.2]);
    }
    // Collar + bell.
    this.part(group, this.geo.torus, trimMat, [0.064, 0.064, 0.064], [0, 0.236, 0.008], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.sphereLo, this.gold, [0.018, 0.018, 0.013], [0, 0.216, 0.078]);
    // Raised paws and haunches.
    this.part(group, this.geo.sphere, bodyMat, [0.03, 0.052, 0.03], [0.1, 0.238, 0.032], [0.1, 0, -0.28]);
    this.part(group, this.geo.sphere, bodyMat, [0.03, 0.052, 0.03], [-0.1, 0.238, 0.032], [0.1, 0, 0.28]);
    this.part(group, this.geo.sphere, bodyMat, [0.05, 0.04, 0.055], [-0.062, 0.07, 0.02]);
    this.part(group, this.geo.sphere, bodyMat, [0.05, 0.04, 0.055], [0.062, 0.07, 0.02]);
    // Coin plaque.
    this.part(group, this.geo.cyl, coinMat, [0.047, 0.011, 0.047], [0, 0.148, 0.083], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.torus, this.goldBright, [0.046, 0.046, 0.046], [0, 0.148, 0.092], [0, 0, 0]);

    const glow = new THREE.Sprite(this.glowMaterial(golden ? "#ffc247" : "#ffb45e"));
    glow.scale.set(golden ? 0.72 : 0.42, golden ? 0.72 : 0.42, 1);
    glow.position.set(0, 0.2, -0.02);
    glow.material.opacity = golden ? 0.55 : 0.16;
    group.add(glow);

    return { group, kind: golden ? "goldcat" : "cat", glow };
  }

  milkTin(): TargetVisual {
    const group = new THREE.Group();
    this.part(group, this.geo.cyl, this.tinLabel, [0.084, 0.3, 0.084], [0, 0.16, 0]);
    this.part(group, this.geo.cyl, this.tin, [0.087, 0.014, 0.087], [0, 0.312, 0]);
    this.part(group, this.geo.cyl, this.tin, [0.087, 0.014, 0.087], [0, 0.008, 0]);
    this.part(group, this.geo.torus, this.tin, [0.085, 0.085, 0.085], [0, 0.296, 0], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.torus, this.tin, [0.085, 0.085, 0.085], [0, 0.026, 0], [Math.PI / 2, 0, 0]);
    return { group, kind: "tin", glow: null };
  }

  neonTile(word: string): TargetVisual {
    const group = new THREE.Group();
    this.part(group, this.geo.box, this.black, [0.3, 0.33, 0.05], [0, 0.185, 0]);
    const face = new THREE.Mesh(this.geo.plane, this.neonMaterial(word));
    face.scale.set(0.29, 0.32, 1);
    face.position.set(0, 0.185, 0.031);
    group.add(face);
    this.part(group, this.geo.box, this.woodDark, [0.08, 0.05, 0.04], [0, 0.37, -0.01]);
    const glow = new THREE.Sprite(this.glowMaterial(neonWordColor(word)));
    glow.scale.set(0.68, 0.68, 1);
    glow.position.set(0, 0.19, -0.02);
    glow.material.opacity = 0.32;
    group.add(glow);
    return { group, kind: "neon", glow };
  }

  pineappleTarget(): TargetVisual {
    const group = new THREE.Group();
    this.part(group, this.geo.sphere, this.pineapple, [0.108, 0.15, 0.108], [0, 0.165, 0]);
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      this.part(
        group,
        this.geo.cone,
        this.leaf,
        [0.026, 0.15, 0.026],
        [Math.cos(angle) * 0.04, 0.35, Math.sin(angle) * 0.04],
        [Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5],
      );
    }
    return { group, kind: "pineapple", glow: null };
  }

  firecracker(): TargetVisual {
    const group = new THREE.Group();
    this.part(group, this.geo.cyl, this.red, [0.078, 0.27, 0.078], [0, 0.14, 0]);
    for (const y of [0.04, 0.14, 0.24]) {
      this.part(group, this.geo.torus, this.gold, [0.079, 0.079, 0.079], [0, y, 0], [Math.PI / 2, 0, 0]);
    }
    this.part(group, this.geo.cyl, this.cream, [0.04, 0.05, 0.04], [0.02, 0.295, 0]);
    this.part(group, this.geo.cyl, this.black, [0.006, 0.1, 0.006], [0.04, 0.35, 0], [0, 0, -0.4]);
    const glow = new THREE.Sprite(this.glowMaterial("#ff8a3d"));
    glow.scale.set(0.3, 0.3, 1);
    glow.position.set(0.062, 0.39, 0);
    glow.material.opacity = 0.75;
    group.add(glow);
    return { group, kind: "firecracker", glow };
  }

  shield(): TargetVisual {
    const group = new THREE.Group();
    this.part(group, this.geo.box, this.shieldFace, [0.46, 0.34, 0.032], [0, 0.2, 0]);
    this.part(group, this.geo.box, this.metal, [0.5, 0.04, 0.05], [0, 0.375, 0]);
    this.part(group, this.geo.box, this.metal, [0.5, 0.04, 0.05], [0, 0.025, 0]);
    this.part(group, this.geo.box, this.hazard, [0.46, 0.055, 0.036], [0, 0.31, 0.001]);
    for (const [x, y] of [
      [-0.2, 0.34],
      [0.2, 0.34],
      [-0.2, 0.06],
      [0.2, 0.06],
    ]) {
      this.part(group, this.geo.sphereLo, this.metal, [0.016, 0.016, 0.012], [x, y, 0.024]);
    }
    this.part(group, this.geo.torus, this.metal, [0.06, 0.06, 0.06], [-0.22, 0.2, 0.02], [Math.PI / 2, 0, 0]);
    return { group, kind: "shield", glow: null };
  }

  /* ---------------------------------------------------------------- */
  /* Furniture                                                        */
  /* ---------------------------------------------------------------- */

  shelf(length: number): THREE.Group {
    const group = new THREE.Group();
    this.part(group, this.geo.box, this.woodLight, [length, 0.075, 0.36], [0, -0.038, 0]);
    this.part(group, this.geo.box, this.woodLight, [length + 0.04, 0.022, 0.05], [0, 0.005, 0.175]);
    this.part(group, this.geo.box, this.woodDark, [length, 0.03, 0.05], [0, -0.075, -0.14]);
    // Warm strip under each shelf.
    this.part(group, this.geo.box, this.strip, [length - 0.2, 0.01, 0.018], [0, -0.074, 0.14]);
    const tag = new THREE.Mesh(
      this.geo.plane,
      new THREE.MeshStandardMaterial({ map: priceTagTexture(), roughness: 0.8, side: THREE.DoubleSide }),
    );
    tag.scale.set(0.19, 0.12, 1);
    tag.position.set(length * 0.28, -0.12, 0.205);
    group.add(tag);
    for (const x of [-length / 2 + 0.06, length / 2 - 0.06]) {
      this.part(group, this.geo.box, this.metal, [0.05, 0.2, 0.2], [x, -0.11, 0]);
      this.part(group, this.geo.torus, this.metal, [0.05, 0.05, 0.05], [x, -0.02, 0.16], [Math.PI / 2, 0, 0]);
    }
    return group;
  }

  corkMesh(): THREE.Mesh {
    const group = new THREE.Mesh(this.geo.cyl, this.cork);
    group.scale.set(0.018, 0.05, 0.018);
    return group;
  }

  gun(): { group: THREE.Group; muzzle: THREE.Object3D } {
    const group = new THREE.Group();
    // Wooden stock.
    this.part(group, this.geo.box, this.wood, [0.135, 0.18, 0.44], [0, -0.025, 0.22], [-0.08, 0, 0]);
    this.part(group, this.geo.box, this.woodDark, [0.1, 0.09, 0.2], [0, 0.03, 0.02]);
    this.part(group, this.geo.box, this.brass, [0.1, 0.02, 0.18], [0, 0.078, 0.1]);
    // Receiver.
    this.part(group, this.geo.box, this.gunMetal, [0.085, 0.085, 0.28], [0, 0.075, -0.09]);
    this.part(group, this.geo.cyl, this.gunMetal, [0.036, 0.82, 0.036], [0, 0.095, -0.6], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.cyl, this.brass, [0.043, 0.03, 0.043], [0, 0.095, -0.32], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.cyl, this.brass, [0.042, 0.025, 0.042], [0, 0.095, -0.86], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.cyl, this.gunMetal, [0.05, 0.1, 0.05], [0, 0.095, -1.0], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.cyl, this.black, [0.022, 0.12, 0.022], [0, 0.095, -1.09], [Math.PI / 2, 0, 0]);
    // Sight.
    this.part(group, this.geo.box, this.black, [0.012, 0.05, 0.03], [0, 0.15, -0.96]);
    this.part(group, this.geo.box, this.black, [0.04, 0.02, 0.03], [0, 0.125, -0.2]);
    // Cork magazine and trigger guard.
    this.part(group, this.geo.cyl, this.cork, [0.03, 0.16, 0.03], [0, 0.05, -0.35], [Math.PI / 2, 0, 0]);
    this.part(group, this.geo.torus, this.gunMetal, [0.045, 0.045, 0.045], [0, 0.0, -0.05], [0, Math.PI / 2, 0]);
    // Front grip.
    this.part(group, this.geo.box, this.wood, [0.06, 0.12, 0.08], [0, -0.03, -0.5], [0.2, 0, 0]);

    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.095, -1.13);
    group.add(muzzle);
    return { group, muzzle };
  }

  corkBowl(): THREE.Group {
    const group = new THREE.Group();
    this.part(group, this.geo.cyl, this.gunMetal, [0.22, 0.1, 0.22], [0, 0.05, 0]);
    this.part(group, this.geo.torus, this.metal, [0.22, 0.22, 0.22], [0, 0.1, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2;
      const radius = i % 3 === 0 ? 0.09 : 0.14;
      this.part(
        group,
        this.geo.cyl,
        this.cork,
        [0.018, 0.06, 0.018],
        [Math.cos(angle) * radius, 0.12, Math.sin(angle) * radius],
        [0.4 + (i % 4) * 0.3, angle, 0.2],
      );
    }
    return group;
  }

  bulbString(count: number): THREE.Group {
    const group = new THREE.Group();
    for (let i = 0; i < count; i += 1) {
      const bulb = new THREE.Mesh(this.geo.sphereLo, this.bulb);
      bulb.scale.setScalar(0.032);
      const t = count === 1 ? 0.5 : i / (count - 1);
      bulb.position.set(-0.5 + t, -Math.sin(t * Math.PI) * 0.08, 0);
      bulb.castShadow = false;
      group.add(bulb);
      const halo = new THREE.Sprite(this.glowMaterial("#ffb45e"));
      halo.scale.set(0.16, 0.16, 1);
      halo.position.copy(bulb.position);
      group.add(halo);
      const shade = new THREE.Mesh(this.geo.cone, this.black);
      shade.scale.set(0.036, 0.03, 0.036);
      shade.position.set(bulb.position.x, bulb.position.y + 0.032, 0);
      group.add(shade);
    }
    return group;
  }

  ownsGeometry(geometry: THREE.BufferGeometry): boolean {
    for (const key of Object.keys(this.geo) as Array<keyof SharedGeo>) {
      if (this.geo[key] === geometry) return true;
    }
    return false;
  }

  ownsMaterial(material: THREE.Material): boolean {
    return this.owned.includes(material);
  }

  dispose(): void {
    for (const item of this.owned) item.dispose();
    this.neon.clear();
    this.glowMaterials.clear();
  }
}
