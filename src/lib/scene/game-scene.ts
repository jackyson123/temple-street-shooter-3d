import * as THREE from "three";
import { GameEngine } from "../game/engine";
import type { HudState, ModeId, RunSummary, TargetKind } from "../game/types";
import { MODE_LABELS, multiplierFor, TIME_ATTACK_SECONDS } from "../game/constants";
import { TARGET_SPECS } from "../game/types";
import { clamp, damp, pickBlocker, pickHit } from "../game/physics";
import { createRng } from "../game/rng";
import { loadBests, saveBest, type BestScores } from "../game/storage";
import { NEON_WORDS } from "../game/types";
import { ModelKit } from "./models";
import { buildBooth, type BoothBuild } from "./booth";
import { TargetField } from "./targets";
import { CorkPool, ImpactRings, MuzzleFlash, PopupField, SparkBurst } from "./effects";
import { GameAudio } from "./audio";
import { layoutFor, type SceneLayout } from "./layout";
import { disposeTextureCache, ensureFonts, neonTileTexture, scorePopupTexture, skyTexture } from "./textures";

export type FxKind = "hit" | "blocked" | "fever" | "award" | "miss";

export interface SceneCallbacks {
  onHud: (state: HudState) => void;
  onRunOver: (summary: RunSummary) => void;
  onFx: (kind: FxKind) => void;
  onReady: () => void;
  onError: (message: string) => void;
}

export interface DebugTarget {
  id: string;
  kind: TargetKind;
  x: number;
  y: number;
  sx: number;
  sy: number;
  covered: boolean;
}

interface Banner {
  text: string;
  kind: HudState["bannerKind"];
}

const AIM_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function disposeGroup(root: THREE.Object3D, kit: ModelKit): void {
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry && !kit.ownsGeometry(mesh.geometry)) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (material && !kit.ownsMaterial(material)) material.dispose();
      }
    }
    const sprite = object as THREE.Sprite;
    if (sprite.isSprite && sprite.material && !kit.ownsMaterial(sprite.material)) {
      sprite.material.dispose();
    }
  });
  root.removeFromParent();
  root.clear();
}

export class TempleStreetScene {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly engine: GameEngine;
  private readonly seed: number;

  private renderer!: THREE.WebGLRenderer;
  private canvas!: HTMLCanvasElement;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture | null = null;

  private kit!: ModelKit;
  private booth!: BoothBuild;
  private worldRoot!: THREE.Group;
  private targets!: TargetField;
  private corks!: CorkPool;
  private sparks!: SparkBurst;
  private popups!: PopupField;
  private rings!: ImpactRings;
  private flash!: MuzzleFlash;
  private gun!: { group: THREE.Group; muzzle: THREE.Object3D };
  private gunPivot = new THREE.Vector3();
  private keyLight!: THREE.SpotLight;
  private readonly audio = new GameAudio();

  private layout: SceneLayout;
  private bests: BestScores;
  private muted = false;
  private contextLost = false;
  private disposed = false;
  private running = false;
  private rafId = 0;
  private lastFrame = 0;
  private elapsed = 0;
  private recoil = 0;
  private overEmitted = false;
  private waveClearAnnounced = false;
  private banner: Banner | null = null;
  private bannerUntil = 0;
  private bannerId = 0;
  private hudDirty = true;
  private lastHudAt = 0;
  private fps = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private loseContextExt: WEBGL_lose_context | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private readonly raycaster = new THREE.Raycaster();
  private readonly aim = new THREE.Vector3(0, 1.7, 0);
  private readonly ndc = new THREE.Vector2(0, 0);
  private readonly tmpVec = new THREE.Vector3();
  private readonly clock = new THREE.Clock();

  constructor(container: HTMLElement, callbacks: SceneCallbacks, seed = 20241207) {
    this.container = container;
    this.callbacks = callbacks;
    this.seed = seed;
    this.engine = new GameEngine("time", seed);
    this.bests = loadBests();
    this.layout = layoutFor(
      container.clientWidth || window.innerWidth || 1280,
      container.clientHeight || window.innerHeight || 800,
    );
    this.banner = null;
  }

  async init(): Promise<void> {
    await ensureFonts();
    if (this.disposed) return;
    this.prewarm();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07050a);
    this.scene.fog = new THREE.FogExp2(0x140b0c, 0.03);
    this.camera = new THREE.PerspectiveCamera(
      this.layout.fov,
      this.container.clientWidth / Math.max(1, this.container.clientHeight),
      0.05,
      60,
    );
    this.camera.position.set(0, this.layout.cameraY, this.layout.cameraZ);
    this.camera.lookAt(0, this.layout.cameraY - 0.02, 0);

    this.createRenderer();
    this.buildWorld();
    this.startDemo();
    this.bindEvents();
    this.resize();

    this.running = true;
    this.clock.start();
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
    this.emitHud();
    this.callbacks.onReady();
  }

  /* ---------------------------------------------------------------- */
  /* Setup                                                             */
  /* ---------------------------------------------------------------- */

  private prewarm(): void {
    for (const spec of Object.values(TARGET_SPECS)) {
      for (const multiplier of [1, 2, 3, 4]) {
        scorePopupTexture(spec.score * multiplier, "gold");
      }
    }
    for (const word of NEON_WORDS) neonTileTexture(word);
  }

  private createRenderer(): void {
    const width = this.container.clientWidth || window.innerWidth || 1280;
    const height = this.container.clientHeight || window.innerHeight || 800;
    const canvas = document.createElement("canvas");
    canvas.className = "game-canvas";
    canvas.setAttribute("aria-label", "廟街夜市神射手 3D 遊戲畫面");
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    this.container.appendChild(canvas);
    this.canvas = canvas;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.loseContextExt = this.renderer.getContext().getExtension("WEBGL_lose_context");
    canvas.addEventListener("webglcontextlost", this.onContextLost);
    canvas.addEventListener("webglcontextrestored", this.onContextRestored);
  }

  private setupEnvironment(): void {
    try {
      const source = skyTexture().clone();
      source.mapping = THREE.EquirectangularReflectionMapping;
      source.needsUpdate = true;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envTexture?.dispose();
      this.envTexture = pmrem.fromEquirectangular(source).texture;
      this.scene.environment = this.envTexture;
      this.scene.environmentIntensity = 0.42;
      source.dispose();
      pmrem.dispose();
    } catch {
      this.scene.environment = null;
    }
  }

  private buildWorld(): void {
    this.setupEnvironment();
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);
    this.kit = new ModelKit();
    this.booth = buildBooth(this.kit, this.layout);
    this.worldRoot.add(this.booth.group);

    this.targets = new TargetField(
      this.kit,
      this.layout,
      this.booth.shelves,
      createRng(this.seed + 7),
    );
    this.worldRoot.add(this.targets.poolRoot);

    this.gun = this.kit.gun();
    this.gun.group.rotation.order = "YXZ";
    this.gunPivot.set(0.07, this.layout.cameraY - 0.44, this.layout.cameraZ - 1.22);
    this.gun.group.position.copy(this.gunPivot);
    this.gun.group.scale.setScalar(0.7);
    this.worldRoot.add(this.gun.group);

    this.corks = new CorkPool(() => this.kit.corkMesh(), this.worldRoot);
    this.sparks = new SparkBurst(this.worldRoot);
    this.popups = new PopupField(this.worldRoot);
    this.rings = new ImpactRings(this.worldRoot);
    this.flash = new MuzzleFlash(this.worldRoot);

    // Room lighting.
    const ambient = new THREE.AmbientLight(0x4a2d1c, 0.34);
    this.worldRoot.add(ambient);
    const hemi = new THREE.HemisphereLight(0x2c3d63, 0x1a0a06, 0.32);
    this.worldRoot.add(hemi);

    const key = new THREE.SpotLight(0xffc38a, 230, 18, 0.82, 0.62, 1.25);
    key.position.set(-0.4, this.layout.shelfYs[2] + 1.9, 3.2);
    key.target.position.set(0, this.layout.shelfYs[1], 0);
    key.castShadow = true;
    key.shadow.mapSize.set(this.layout.shadowMapSize, this.layout.shadowMapSize);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 16;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.02;
    this.worldRoot.add(key, key.target);
    this.keyLight = key;

    const fill = new THREE.PointLight(0xff8a4a, 8, 7, 2);
    fill.position.set(0, 1.0, 1.8);
    this.worldRoot.add(fill);

    const gunLight = new THREE.PointLight(0xffb070, 3.2, 2.6, 2);
    gunLight.position.set(0.35, this.layout.cameraY - 0.3, this.layout.cameraZ - 0.6);
    this.worldRoot.add(gunLight);

    const rim = new THREE.SpotLight(0x63d8ff, 110, 12, 0.9, 0.7, 1.6);
    rim.position.set(-this.layout.boothWidth * 0.75, 2.6, 2.2);
    rim.target.position.set(0, 1.6, 0);
    this.worldRoot.add(rim, rim.target);

    const interior = new THREE.PointLight(0xffa25a, 14, 5.5, 2);
    interior.position.set(0, this.layout.shelfYs[2] + 0.42, 1.5);
    this.worldRoot.add(interior);

    this.resizeCamera();
    this.emitHud();
  }

  private teardownWorld(): void {
    this.corks?.dispose();
    this.sparks?.dispose();
    this.popups?.dispose();
    this.rings?.dispose();
    this.flash?.dispose();
    this.targets?.dispose();
    if (this.kit && this.worldRoot) disposeGroup(this.worldRoot, this.kit);
    this.kit?.dispose();
    this.worldRoot?.removeFromParent();
  }

  /* ---------------------------------------------------------------- */
  /* Game flow                                                         */
  /* ---------------------------------------------------------------- */

  private resetTargets(): void {
    const plan = this.engine.planTargets();
    this.targets.setRng(createRng(this.seed + this.engine.wave * 131));
    this.targets.reset(plan.targets, plan.shields, this.engine.config.shelfSpeed);
    this.waveClearAnnounced = false;
  }

  private startDemo(): void {
    this.engine.status = "title";
    const plan = this.engine.planTargets();
    this.targets.reset(plan.targets, plan.shields, 0.55);
    this.banner = null;
  }

  setPendingMode(mode: ModeId): void {
    if (this.engine.status !== "title") return;
    this.engine.setMode(mode);
    this.startDemo();
    this.emitHud();
  }

  finishRunNow(): void {
    if (this.engine.status === "playing" || this.engine.status === "paused") {
      this.engine.status = "playing";
      this.endRun();
    }
  }

  start(mode?: ModeId): void {
    this.audio.unlock();
    if (mode) this.engine.setMode(mode);
    this.engine.start();
    this.bests = loadBests();
    this.resetTargets();
    this.overEmitted = false;
    this.recoil = 0;
    this.banner = { text: `${MODE_LABELS[this.engine.mode].zh} · 開始！`, kind: "wave" };
    this.bannerUntil = this.elapsed + 1.6;
    this.bannerId += 1;
    this.clock.getDelta();
    this.emitHud();
  }

  restart(): void {
    this.start(this.engine.mode);
  }

  quit(): void {
    this.engine.status = "title";
    this.startDemo();
    this.overEmitted = false;
    this.audio.ui();
    this.emitHud();
  }

  pause(): void {
    if (this.engine.status !== "playing") return;
    this.engine.pause();
    this.audio.ui();
    this.emitHud();
  }

  resume(): void {
    if (this.engine.status !== "paused") return;
    this.engine.resume();
    this.clock.getDelta();
    this.audio.ui();
    this.emitHud();
  }

  togglePause(): void {
    if (this.engine.status === "playing") this.pause();
    else if (this.engine.status === "paused") this.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.audio.setMuted(muted);
    this.emitHud();
  }

  get isMuted(): boolean {
    return this.muted;
  }

  private endRun(): void {
    if (this.overEmitted) return;
    this.overEmitted = true;
    this.engine.finishRun();
    const mode = this.engine.mode;
    const previousBest = this.bests[mode];
    const isNewBest = this.engine.score > previousBest;
    if (isNewBest) this.bests = saveBest(mode, this.engine.score);
    this.audio.over();
    this.callbacks.onRunOver(this.engine.summary(Math.max(previousBest, this.engine.score), isNewBest));
    this.emitHud();
  }

  /* ---------------------------------------------------------------- */
  /* Shooting                                                          */
  /* ---------------------------------------------------------------- */

  private updateAimFromNdc(x: number, y: number): void {
    this.ndc.set(x, y);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = this.tmpVec;
    if (this.raycaster.ray.intersectPlane(AIM_PLANE, hit)) {
      const limitX = this.layout.boothWidth / 2 + 0.2;
      hit.x = clamp(hit.x, -limitX, limitX);
      hit.y = clamp(hit.y, 0.35, this.layout.shelfYs[2] + 0.72);
      this.aim.copy(hit);
    }
  }

  shoot(): boolean {
    this.audio.unlock();
    if (this.engine.status !== "playing") return false;
    if (!this.engine.canFire()) {
      this.showBanner("冇子彈喇！等下一關", "blocked");
      this.emitHud();
      return false;
    }
    this.engine.fire();
    this.audio.shoot();
    this.recoil = 1;
    const muzzle = this.gun.muzzle.getWorldPosition(new THREE.Vector3());
    this.flash.flash(muzzle);
    const aim = this.aim.clone();
    aim.z = 0;
    this.corks.fire(muzzle, aim, () => this.resolveShot(aim));
    this.emitHud();
    return true;
  }

  shootAtWorld(x: number, y: number): boolean {
    this.aim.set(x, y, 0);
    return this.shoot();
  }

  private resolveShot(aim: THREE.Vector3): void {
    if (this.engine.status !== "playing") return;
    const blockers = this.targets.getBlockers();
    const blocker = pickBlocker(aim.x, aim.y, blockers);
    if (blocker) {
      this.targets.shieldPing(blocker.id);
      this.engine.shieldHit();
      this.audio.blocked();
      this.sparks.burst(aim, "#a9d8ff", 14, 0.7);
      this.rings.spawn(aim, "#9fd8ff", 0.8);
      this.showBanner("擋住了！", "blocked");
      this.callbacks.onFx("blocked");
      this.emitHud();
      return;
    }
    const aimables = this.targets.getAimables();
    const target = pickHit(aim.x, aim.y, aimables);
    if (!target) {
      this.engine.miss();
      this.audio.thunk();
      this.sparks.burst(new THREE.Vector3(aim.x, aim.y, 0.02), "#ffca7a", 6, 0.5);
      this.callbacks.onFx("miss");
      this.emitHud();
      return;
    }
    this.applyHit(target.id);
  }

  private applyHit(id: string): void {
    const target = this.targets.findById(id);
    if (!target || !target.alive) return;
    const kind = target.kind;
    const spec = TARGET_SPECS[kind];
    const beforeMultiplier = multiplierFor(this.engine.streak);
    const beforeFever = this.engine.fever;
    const outcome = this.engine.hit(kind);
    if (!outcome) return;

    const world = target.visual.group.getWorldPosition(new THREE.Vector3());
    world.y += spec.height * 0.5 * this.layout.targetScale;
    this.targets.kill(id);

    const colors: Record<TargetKind, string> = {
      cat: "#ffd08a",
      tin: "#cfe8ff",
      neon: "#8ff4ff",
      pineapple: "#ffcf6a",
      goldcat: "#ffd34d",
      firecracker: "#ff7a3a",
      shield: "#a9d8ff",
    };
    this.sparks.burst(world, colors[kind], kind === "goldcat" ? 44 : 20, kind === "goldcat" ? 1.5 : 1);
    this.rings.spawn(world, colors[kind], kind === "goldcat" ? 1.7 : 1);
    this.popups.spawn(outcome.points, "gold", world);

    switch (kind) {
      case "tin":
        this.audio.tin();
        break;
      case "neon":
        this.audio.chime();
        break;
      case "goldcat":
        this.audio.award();
        this.showBanner("大獎！招財金貓 ×4", "award");
        this.callbacks.onFx("award");
        break;
      case "firecracker":
        this.audio.thunk();
        break;
      case "pineapple":
        this.audio.chime();
        break;
      default:
        this.audio.chime();
    }

    if (kind === "firecracker") this.explode(world);

    if (outcome.waveCleared) {
      this.announceWaveClear(outcome.wave);
    } else if (outcome.fever && !beforeFever) {
      this.audio.fever();
      this.showBanner("FEVER ×4！", "fever");
      this.callbacks.onFx("fever");
    } else if (outcome.multiplier > beforeMultiplier) {
      this.showBanner(`COMBO ×${outcome.multiplier}`, "fever");
      this.callbacks.onFx("fever");
    } else {
      this.callbacks.onFx("hit");
    }

    this.emitHud();
  }

  private explode(origin: THREE.Vector3): void {
    this.sparks.burst(origin, "#ff9a4d", 60, 1.8);
    this.rings.spawn(origin, "#ff9a4d", 2.6);
    this.flash.flash(origin);
    const victims = this.targets.nearest(origin, 0.95, 3);
    for (const victim of victims) {
      const spec = TARGET_SPECS[victim.kind];
      const bonus = this.engine.addBonus(spec.score);
      const world = victim.visual.group.getWorldPosition(new THREE.Vector3());
      world.y += spec.height * 0.5 * this.layout.targetScale;
      this.targets.kill(victim.id);
      this.sparks.burst(world, "#ffb066", 18, 1.1);
      this.popups.spawn(bonus, "gold", world);
    }
    if (this.engine.awaitingWave && !this.waveClearAnnounced) {
      this.announceWaveClear(this.engine.wave);
    }
  }

  private announceWaveClear(wave: number): void {
    if (this.waveClearAnnounced) return;
    this.waveClearAnnounced = true;
    this.audio.wave();
    this.showBanner(`第 ${wave} 關完成！`, "wave");
    this.callbacks.onFx("award");
  }

  private showBanner(text: string, kind: HudState["bannerKind"]): void {
    this.banner = { text, kind };
    this.bannerUntil = this.elapsed + 1.9;
    this.bannerId += 1;
  }

  /* ---------------------------------------------------------------- */
  /* Loop                                                              */
  /* ---------------------------------------------------------------- */

  private tick = (): void => {
    if (!this.running || this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.fps = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }
    if (this.contextLost) return;
    this.simulate(dt);
    this.renderer.render(this.scene, this.camera);
  };

  /** Advance the whole simulation by `dt` seconds (shared by the loop and tests). */
  private simulate(dt: number): void {
    this.elapsed += dt;

    const status = this.engine.status;
    if (status === "playing") {
      const before = this.engine.status;
      const result = this.engine.tick(dt);
      if (result.waveStarted !== null) {
        this.resetTargets();
        this.showBanner(`第 ${result.waveStarted} 關`, "wave");
        this.audio.wave();
      }
      if (result.timeUp || (before === "playing" && this.engine.status === "over")) {
        this.endRun();
      }
    }

    const playing = this.engine.status === "playing";
    this.targets.setSpeed(playing ? this.engine.config.shelfSpeed : 0.55);
    this.targets.update(dt);
    this.corks.update(dt);
    this.sparks.update(dt);
    this.popups.update(dt);
    this.rings.update(dt);
    this.flash.update(dt);

    this.updateGun(dt);
    this.updateCamera(dt);
    this.updateAmbient();

    if (this.banner && this.elapsed > this.bannerUntil) {
      this.banner = null;
      this.hudDirty = true;
    }
    if (this.hudDirty && performance.now() - this.lastHudAt > 90) {
      this.emitHud();
    }
  }

  /** Deterministic stepping for automated checks while software WebGL throttles rAF. */
  debugStep(seconds = 0.2): void {
    if (this.contextLost) return;
    const total = Math.min(2, Math.max(0.016, seconds));
    const steps = Math.max(1, Math.ceil(total / 0.016));
    const step = total / steps;
    for (let i = 0; i < steps; i += 1) this.simulate(step);
    this.emitHud();
    this.renderer.render(this.scene, this.camera);
  }

  private updateGun(dt: number): void {
    const pivot = this.gunPivot;
    const dx = this.aim.x - pivot.x;
    const dy = this.aim.y - pivot.y;
    const dz = -pivot.z;
    const yaw = clamp(Math.atan2(-dx, dz === 0 ? -1 : -dz), -0.42, 0.42);
    const pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.12, 0.52);
    this.gun.group.rotation.y = damp(this.gun.group.rotation.y, yaw, 11, dt);
    this.gun.group.rotation.x = damp(this.gun.group.rotation.x, pitch, 11, dt);
    this.recoil = Math.max(0, this.recoil - dt * 7.5);
    const kick = this.recoil;
    this.gun.group.position.set(
      pivot.x + Math.sin(this.elapsed * 0.9) * 0.004,
      pivot.y + Math.sin(this.elapsed * 1.15) * 0.005 - kick * 0.015,
      pivot.z + kick * 0.13,
    );
    this.gun.group.rotation.x += kick * 0.07;
  }

  private updateCamera(dt: number): void {
    const targetY = this.layout.cameraY + Math.sin(this.elapsed * 0.8) * 0.005 - this.recoil * 0.012;
    this.camera.position.y = damp(this.camera.position.y, targetY, 6, dt);
    this.camera.position.z = damp(
      this.camera.position.z,
      this.layout.cameraZ + this.recoil * 0.045,
      8,
      dt,
    );
    this.camera.lookAt(0, this.layout.cameraY + (this.aim.y - this.layout.cameraY) * 0.02, 0);
  }

  private updateAmbient(): void {
    const flicker = 0.88 + Math.sin(this.elapsed * 17) * 0.03 + Math.sin(this.elapsed * 6.3) * 0.04;
    for (let i = 0; i < this.booth.bulbLights.length; i += 1) {
      this.booth.bulbLights[i].intensity = 7 * flicker * (0.9 + Math.sin(this.elapsed * 2 + i) * 0.1);
    }
    this.booth.neonLight.intensity = 6 + Math.sin(this.elapsed * 2.4) * 0.7;
    this.booth.backdrop.position.x = Math.sin(this.elapsed * 0.05) * 0.12;
    this.keyLight.intensity = 140 + Math.sin(this.elapsed * 1.7) * 4;
  }

  /* ---------------------------------------------------------------- */
  /* Events                                                            */
  /* ---------------------------------------------------------------- */

  private bindEvents(): void {
    this.canvas.addEventListener("pointermove", this.onPointerMove);
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  private onPointerMove = (event: PointerEvent): void => {
    if (this.engine.status === "paused") return;
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    this.updateAimFromNdc(x, y);
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    this.updateAimFromNdc(x, y);
    this.audio.unlock();
    this.shoot();
  };

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    this.contextLost = true;
    this.emitHud();
  };

  private onContextRestored = (): void => {
    this.rebuildAfterContextLoss();
  };

  private rebuildAfterContextLoss(): void {
    if (this.disposed) return;
    try {
      this.teardownWorld();
      this.envTexture?.dispose();
      this.envTexture = null;
      this.renderer.dispose();
      this.canvas.remove();
      this.createRenderer();
      this.buildWorld();
      if (this.engine.status === "title") this.startDemo();
      else if (this.engine.status !== "over") this.resetTargets();
      this.resize();
      this.contextLost = false;
      this.emitHud();
    } catch (error) {
      this.callbacks.onError(error instanceof Error ? error.message : "WebGL 重建失敗");
    }
  }

  resize(): void {
    if (this.disposed || !this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    const next = layoutFor(width, height);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    if (next.id !== this.layout.id) {
      const previous = this.layout;
      this.layout = next;
      if (this.worldRoot) {
        this.teardownWorld();
        this.buildWorld();
        if (this.engine.status === "title") this.startDemo();
        else this.resetTargets();
      }
      void previous;
    } else {
      this.resizeCamera();
    }
    this.camera.updateProjectionMatrix();
  }

  private resizeCamera(): void {
    if (!this.camera) return;
    this.camera.fov = this.layout.fov;
    this.camera.position.set(0, this.layout.cameraY, this.layout.cameraZ);
    this.camera.lookAt(0, this.layout.cameraY - 0.02, 0);
    this.camera.updateProjectionMatrix();
    if (this.gun) {
      this.gunPivot.set(0.07, this.layout.cameraY - 0.44, this.layout.cameraZ - 1.22);
      this.gun.group.position.copy(this.gunPivot);
    }
  }

  /* ---------------------------------------------------------------- */
  /* HUD + debug                                                       */
  /* ---------------------------------------------------------------- */

  private emitHud(): void {
    this.hudDirty = false;
    this.lastHudAt = performance.now();
    const best = this.bests[this.engine.mode];
    const state: HudState = {
      mode: this.engine.mode,
      status: this.engine.status,
      score: this.engine.score,
      best,
      streak: this.engine.streak,
      maxStreak: this.engine.maxStreak,
      multiplier: this.engine.multiplier,
      fever: this.engine.fever,
      timeLeft: this.engine.mode === "time" ? this.engine.timeLeft : 0,
      ammo: this.engine.mode === "wave" ? this.engine.ammo : Infinity,
      wave: this.engine.wave,
      waveScore: this.engine.waveScore,
      waveTarget: this.engine.config.targetScore,
      hits: this.engine.hits,
      shots: this.engine.shots,
      paused: this.engine.status === "paused",
      muted: this.muted,
      waveBanner: this.banner?.text ?? null,
      bannerKind: this.banner?.kind ?? null,
      bannerId: this.bannerId,
    };
    this.callbacks.onHud(state);
  }

  debugTargets(): DebugTarget[] {
    const rect = this.canvas.getBoundingClientRect();
    const aimables = this.targets.getAimables();
    const blockers = this.targets.getBlockers();
    const out: DebugTarget[] = [];
    for (const aimable of aimables) {
      const target = this.targets.findById(aimable.id);
      if (!target) continue;
      const point = new THREE.Vector3(aimable.x, aimable.y, 0).project(this.camera);
      const covered = blockers.some(
        (blocker) =>
          Math.abs(aimable.x - blocker.x) <= blocker.halfWidth &&
          Math.abs(aimable.y - blocker.y) <= blocker.halfHeight,
      );
      out.push({
        id: aimable.id,
        kind: target.kind,
        x: aimable.x,
        y: aimable.y,
        sx: (point.x * 0.5 + 0.5) * rect.width,
        sy: (-point.y * 0.5 + 0.5) * rect.height,
        covered,
      });
    }
    return out;
  }

  debugProject(x: number, y: number, z: number): { sx: number; sy: number; ndcZ: number } {
    const rect = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector3(x, y, z).project(this.camera);
    return {
      sx: (point.x * 0.5 + 0.5) * rect.width,
      sy: (-point.y * 0.5 + 0.5) * rect.height,
      ndcZ: point.z,
    };
  }

  debugState(): Record<string, unknown> {
    const info = this.renderer?.info;
    return {
      ready: true,
      status: this.engine.status,
      mode: this.engine.mode,
      score: this.engine.score,
      best: this.bests[this.engine.mode],
      streak: this.engine.streak,
      multiplier: this.engine.multiplier,
      fever: this.engine.fever,
      timeLeft: this.engine.timeLeft,
      ammo: this.engine.ammo,
      wave: this.engine.wave,
      waveScore: this.engine.waveScore,
      waveTarget: this.engine.config.targetScore,
      hits: this.engine.hits,
      shots: this.engine.shots,
      lives: this.targets.aliveCount,
      shields: this.targets.getShieldCount(),
      contextLost: this.contextLost,
      fps: Math.round(this.fps),
      geometries: info?.memory.geometries ?? 0,
      textures: info?.memory.textures ?? 0,
      programs: info?.programs?.length ?? 0,
      calls: info?.render.calls ?? 0,
      triangles: info?.render.triangles ?? 0,
      layout: this.layout.id,
      build: "1.0.0",
      camera: {
        x: Number(this.camera.position.x.toFixed(2)),
        y: Number(this.camera.position.y.toFixed(2)),
        z: Number(this.camera.position.z.toFixed(2)),
        fov: this.camera.fov,
      },
      canvas: { width: this.canvas.clientWidth, height: this.canvas.clientHeight },
    };
  }

  debugShootAt(sx: number, sy: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const x = (sx / rect.width) * 2 - 1;
    const y = -((sy / rect.height) * 2 - 1);
    this.updateAimFromNdc(x, y);
    return this.shoot();
  }

  debugShootTarget(id: string): boolean {
    const aimable = this.targets.getAimables().find((item) => item.id === id);
    if (!aimable) return false;
    return this.shootAtWorld(aimable.x, aimable.y + 0.01);
  }

  debugEndRun(): void {
    if (this.engine.status === "playing") {
      this.engine.timeLeft = 0;
      this.endRun();
    }
  }

  debugLoseContext(): boolean {
    if (!this.loseContextExt) return false;
    this.contextLost = true;
    this.loseContextExt.loseContext();
    return true;
  }

  debugRestoreContext(): boolean {
    if (!this.loseContextExt) return false;
    this.loseContextExt.restoreContext();
    return true;
  }

  debugSetTime(seconds: number): void {
    if (this.engine.mode === "time") this.engine.timeLeft = clamp(seconds, 0.05, TIME_ATTACK_SECONDS);
  }

  dispose(): void {
    this.disposed = true;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.canvas?.removeEventListener("pointermove", this.onPointerMove);
    this.canvas?.removeEventListener("pointerdown", this.onPointerDown);
    this.canvas?.removeEventListener("webglcontextlost", this.onContextLost);
    this.canvas?.removeEventListener("webglcontextrestored", this.onContextRestored);
    this.teardownWorld();
    this.envTexture?.dispose();
    this.envTexture = null;
    this.renderer?.dispose();
    this.canvas?.remove();
    this.audio.dispose();
    disposeTextureCache();
  }
}
