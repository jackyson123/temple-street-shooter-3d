import * as THREE from "three";
import { ModelKit } from "./models";
import type { SceneLayout } from "./layout";
import {
  awningStripeTexture,
  buildingTexture,
  cautionTexture,
  darkPlankTexture,
  neonSideTexture,
  posterTexture,
  priceBoardTexture,
  prizeBannerTexture,
  backGlowTexture,
  signTexture,
  skyTexture,
  woodTexture,
} from "./textures";

export interface BoothBuild {
  group: THREE.Group;
  shelves: THREE.Group[];
  neonLight: THREE.PointLight;
  bulbLights: THREE.PointLight[];
  signLight: THREE.SpotLight;
  backdrop: THREE.Group;
}

function mesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  scale: [number, number, number],
  position: [number, number, number],
  rotation?: [number, number, number],
): THREE.Mesh {
  const item = new THREE.Mesh(geometry, material);
  item.scale.set(scale[0], scale[1], scale[2]);
  item.position.set(position[0], position[1], position[2]);
  if (rotation) item.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(item);
  return item;
}

export function buildBooth(kit: ModelKit, layout: SceneLayout): BoothBuild {
  const group = new THREE.Group();
  const backdrop = new THREE.Group();
  const { geo } = kit;
  const half = layout.boothWidth / 2;
  const shelfYs = layout.shelfYs;
  const topY = shelfYs[2] + 0.7;

  /* ---------------------------------------------------------------- */
  /* Backdrop: sky, city blocks, night market silhouettes              */
  /* ---------------------------------------------------------------- */
  const sky = new THREE.Mesh(
    geo.plane,
    new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false }),
  );
  sky.scale.set(34, 16, 1);
  sky.position.set(0, 5.5, -11);
  backdrop.add(sky);

  const buildingSpecs: Array<[number, number, number, number, number]> = [
    [-6.4, 3.4, 5.2, 3.2, 1],
    [-2.9, 4.4, 4.2, 4.4, 2],
    [1.6, 3.9, 4.6, 3.8, 3],
    [5.6, 3.1, 5.0, 2.8, 4],
    [-10.5, 2.9, 4.4, 2.6, 5],
    [9.6, 3.2, 4.2, 3.0, 6],
  ];
  for (const [x, y, w, h, seed] of buildingSpecs) {
    const facade = new THREE.Mesh(
      geo.plane,
      new THREE.MeshBasicMaterial({ map: buildingTexture(seed), fog: true }),
    );
    facade.scale.set(w, h, 1);
    facade.position.set(x, y, -8.4 - (seed % 3) * 0.35);
    backdrop.add(facade);
  }

  // Distant neon haze.
  const hazeMaterial = new THREE.SpriteMaterial({
    map: kit.glowMaterial("#ff7a3c").map,
    color: new THREE.Color("#ff7a3c"),
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  for (const [x, y, s] of [
    [-4.6, 2.1, 5.4],
    [3.2, 1.6, 4.2],
    [0, 0.6, 6.5],
  ]) {
    const haze = new THREE.Sprite(hazeMaterial);
    haze.scale.set(s, s * 0.7, 1);
    haze.position.set(x, y, -7.6);
    backdrop.add(haze);
  }

  // Far crowd silhouettes.
  const silhouette = new THREE.MeshBasicMaterial({ color: 0x0a0709, fog: true });
  for (let i = 0; i < 22; i += 1) {
    const x = -6.6 + i * 0.62 + ((i * 37) % 13) * 0.04;
    const height = 0.55 + ((i * 53) % 23) / 100;
    const person = new THREE.Group();
    mesh(person, geo.sphereLo, silhouette, [0.13, 0.16, 0.1], [0, height, 0]);
    mesh(person, geo.box, silhouette, [0.26, height, 0.16], [0, height / 2, 0]);
    person.position.set(x, 0, -4.4 - ((i * 17) % 5) * 0.22);
    backdrop.add(person);
  }

  // Hanging lanterns.
  for (let i = 0; i < 6; i += 1) {
    const lantern = new THREE.Group();
    const body = new THREE.Mesh(
      geo.sphere,
      new THREE.MeshStandardMaterial({
        color: 0xff4b32,
        emissive: 0xff3a1e,
        emissiveIntensity: 1.6,
        roughness: 0.55,
      }),
    );
    body.scale.set(0.16, 0.2, 0.16);
    lantern.add(body);
    mesh(lantern, geo.cyl, kit.gold, [0.03, 0.04, 0.03], [0, 0.2, 0]);
    mesh(lantern, geo.cyl, kit.gold, [0.02, 0.16, 0.02], [0, 0.3, 0]);
    lantern.position.set(-4.8 + i * 1.95, 3.35 + (i % 3) * 0.22, -2.2 - (i % 2) * 0.7);
    backdrop.add(lantern);
  }

  group.add(backdrop);

  /* ---------------------------------------------------------------- */
  /* Booth shell                                                       */
  /* ---------------------------------------------------------------- */
  const floor = mesh(group, geo.plane, kit.woodDark, [16, 8, 1], [0, 0.015, 1.4], [-Math.PI / 2, 0, 0]);
  floor.receiveShadow = true;

  const wall = mesh(group, geo.box, kit.woodDark, [layout.boothWidth + 0.5, topY + 0.2, 0.12], [0, (topY + 0.2) / 2, -0.62]);
  wall.receiveShadow = true;
  wall.material = new THREE.MeshStandardMaterial({
    color: 0x6e4630,
    map: darkPlankTexture(),
    roughness: 0.92,
    emissive: 0x2a0f06,
    emissiveIntensity: 0.35,
  });
  const backGlow = new THREE.Mesh(
    geo.plane,
    new THREE.MeshBasicMaterial({ map: backGlowTexture(), transparent: true, depthWrite: false, opacity: 0.9 }),
  );
  backGlow.scale.set(layout.boothWidth + 0.1, topY - 0.6, 1);
  backGlow.position.set(0, topY / 2 + 0.1, -0.55);
  group.add(backGlow);

  // Pegboard of prizes on the back wall.
  for (let i = 0; i < 3; i += 1) {
    const poster = new THREE.Mesh(
      geo.plane,
      new THREE.MeshStandardMaterial({ map: posterTexture(i), roughness: 0.85 }),
    );
    poster.scale.set(0.34, 0.48, 1);
    poster.position.set(-half + 0.55 + i * (layout.boothWidth - 1.1) * 0.5, topY - 0.48, -0.55);
    group.add(poster);
  }

  for (const x of [-half, half]) {
    const post = mesh(group, geo.box, kit.wood, [0.14, topY + 0.15, 0.16], [x, (topY + 0.15) / 2, 0.06]);
    post.castShadow = true;
    post.receiveShadow = true;
    mesh(group, geo.box, kit.woodDark, [0.2, 0.1, 0.22], [x, 0.05, 0.06]);
  }

  const topBeam = mesh(group, geo.box, kit.wood, [layout.boothWidth + 0.36, 0.18, 0.24], [0, topY, 0.06]);
  topBeam.castShadow = true;

  // Lower counter.
  const counterY = 0.62;
  const counter = mesh(group, geo.box, kit.wood, [layout.boothWidth + 0.26, 0.16, 0.62], [0, counterY, 0.75]);
  counter.castShadow = true;
  counter.receiveShadow = true;
  const front = mesh(
    group,
    geo.box,
    new THREE.MeshStandardMaterial({ color: 0x7a4a28, map: woodTexture(), roughness: 0.85 }),
    [layout.boothWidth + 0.1, 0.56, 0.1],
    [0, counterY - 0.34, 1.02],
  );
  front.castShadow = true;
  mesh(group, geo.box, kit.woodDark, [layout.boothWidth + 0.1, 0.05, 0.1], [0, counterY - 0.64, 1.02]);
  for (let i = 0; i < 5; i += 1) {
    mesh(group, geo.box, kit.gold, [0.035, 0.02, 0.02], [-1.4 + i * 0.7, counterY - 0.18, 1.08]);
  }

  // Cork bowl on the counter.
  const bowl = kit.corkBowl();
  bowl.position.set(-half + 0.55, counterY + 0.08, 0.92);
  group.add(bowl);

  /* ---------------------------------------------------------------- */
  /* Sign and awning                                                   */
  /* ---------------------------------------------------------------- */
  const signW = Math.min(layout.boothWidth * 0.8, 4.2);
  const signH = 0.55;
  const signY = topY + 0.26;
  const sign = mesh(group, geo.box, kit.woodDark, [signW + 0.14, signH + 0.07, 0.08], [0, signY, 0.2]);
  sign.castShadow = true;
  const signFace = new THREE.Mesh(
    geo.plane,
    new THREE.MeshStandardMaterial({
      map: signTexture(),
      color: 0xd8c6a2,
      roughness: 0.7,
      emissive: 0x3a1b06,
      emissiveIntensity: 0.18,
    }),
  );
  signFace.scale.set(signW, signH, 1);
  signFace.position.set(0, signY, 0.246);
  group.add(signFace);
  mesh(group, geo.box, kit.gold, [signW + 0.2, 0.03, 0.1], [0, signY + signH / 2 + 0.045, 0.2]);
  mesh(group, geo.box, kit.gold, [signW + 0.2, 0.03, 0.1], [0, signY - signH / 2 - 0.045, 0.2]);
  for (const x of [-signW / 2 - 0.1, signW / 2 + 0.1]) {
    mesh(group, geo.sphereLo, kit.gold, [0.045, 0.045, 0.045], [x, signY + signH / 2 + 0.07, 0.2]);
  }

  // Scalloped red / white / blue awning.
  const awning = new THREE.Group();
  const panels = layout.awningPanels;
  const panelW = (layout.boothWidth + 0.3) / panels;
  const awningFrontZ = 0.34;
  const awningFrontY = topY - 0.12;
  const awningBackY = topY + 0.06;
  for (let i = 0; i < panels; i += 1) {
    const x = -layout.boothWidth / 2 - 0.15 + panelW * (i + 0.5);
    const run = Math.hypot(awningFrontZ, awningBackY - awningFrontY) + 0.05;
    const fabric = new THREE.Mesh(
      geo.plane,
      new THREE.MeshStandardMaterial({
        map: awningStripeTexture(i),
        roughness: 0.92,
        side: THREE.DoubleSide,
      }),
    );
    fabric.scale.set(panelW + 0.006, run, 1);
    fabric.position.set(x, (awningFrontY + awningBackY) / 2, awningFrontZ / 2);
    fabric.rotation.x = -Math.PI / 2 + Math.atan2(awningBackY - awningFrontY, awningFrontZ);
    fabric.castShadow = true;
    fabric.receiveShadow = true;
    awning.add(fabric);

    const scallop = new THREE.Mesh(
      geo.cyl,
      new THREE.MeshStandardMaterial({ map: awningStripeTexture(i), roughness: 0.92 }),
    );
    scallop.scale.set(0.07, panelW, 0.07);
    scallop.rotation.z = Math.PI / 2;
    scallop.position.set(x, awningFrontY - 0.055, awningFrontZ);
    scallop.castShadow = true;
    awning.add(scallop);
  }
  const valance = mesh(
    awning,
    geo.box,
    kit.red,
    [layout.boothWidth + 0.34, 0.075, 0.025],
    [0, awningFrontY + 0.03, awningFrontZ],
  );
  valance.castShadow = true;
  for (const x of [-layout.boothWidth / 2 - 0.05, layout.boothWidth / 2 + 0.05]) {
    const arm = mesh(awning, geo.box, kit.woodDark, [0.07, 0.07, awningFrontZ], [x, awningFrontY + 0.05, awningFrontZ / 2]);
    arm.rotation.x = -0.36;
    arm.castShadow = true;
  }
  group.add(awning);

  // Bulb strings across the awning.
  const bulbString = kit.bulbString(layout.bulbCount);
  bulbString.scale.set(layout.boothWidth + 0.3, 0.34, 1);
  bulbString.position.set(0, awningFrontY - 0.07, awningFrontZ + 0.02);
  group.add(bulbString);
  const wire = mesh(group, geo.box, kit.black, [layout.boothWidth + 0.32, 0.012, 0.012], [0, awningFrontY - 0.05, awningFrontZ + 0.02]);
  wire.castShadow = false;
  const secondString = kit.bulbString(Math.max(8, Math.round(layout.bulbCount * 0.6)));
  secondString.scale.set(layout.boothWidth * 0.94, 0.26, 1);
  secondString.position.set(0, topY - 0.32, 0.42);
  group.add(secondString);

  /* ---------------------------------------------------------------- */
  /* Side signage                                                      */
  /* ---------------------------------------------------------------- */
  const neonMaterial = new THREE.MeshBasicMaterial({
    map: neonSideTexture(),
    transparent: true,
    toneMapped: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const neon = new THREE.Mesh(geo.plane, neonMaterial);
  neon.scale.set(0.8, 1.0, 1);
  neon.position.set(-half - 0.48, shelfYs[1] + 0.55, 0.42);
  neon.rotation.y = 0.18;
  group.add(neon);
  const neonGlow = new THREE.Sprite(kit.glowMaterial("#5fe6ff"));
  neonGlow.scale.set(1.9, 2.1, 1);
  neonGlow.position.set(-half - 0.48, shelfYs[1] + 0.55, 0.4);
  neonGlow.material.opacity = 0.22;
  group.add(neonGlow);

  const prize = new THREE.Mesh(
    geo.plane,
    new THREE.MeshStandardMaterial({ map: prizeBannerTexture(), roughness: 0.85, side: THREE.DoubleSide }),
  );
  prize.scale.set(0.42, 0.98, 1);
  prize.position.set(half + 0.36, shelfYs[1] + 0.28, 0.5);
  prize.rotation.y = -0.2;
  group.add(prize);
  mesh(group, geo.box, kit.woodDark, [0.5, 0.03, 0.03], [half + 0.36, shelfYs[1] + 0.78, 0.5], [0, 0, -0.02]);

  const price = new THREE.Mesh(
    geo.plane,
    new THREE.MeshStandardMaterial({ map: priceBoardTexture(), roughness: 0.8, side: THREE.DoubleSide }),
  );
  price.scale.set(0.46, 0.58, 1);
  price.position.set(-half - 0.14, 1.02, 1.02);
  price.rotation.y = 0.22;
  group.add(price);
  mesh(group, geo.box, kit.woodDark, [0.52, 0.03, 0.04], [-half - 0.14, 1.33, 1.02], [0, 0.22, 0]);

  const caution = new THREE.Mesh(
    geo.plane,
    new THREE.MeshStandardMaterial({ map: cautionTexture(), roughness: 0.85, side: THREE.DoubleSide }),
  );
  caution.scale.set(0.4, 0.29, 1);
  caution.position.set(half + 0.1, 0.86, 0.94);
  caution.rotation.y = -0.25;
  group.add(caution);
  mesh(group, geo.box, kit.woodDark, [0.46, 0.03, 0.04], [half + 0.1, 1.01, 0.94], [0, -0.25, 0]);

  /* ---------------------------------------------------------------- */
  /* Shelves                                                           */
  /* ---------------------------------------------------------------- */
  const shelves: THREE.Group[] = [];
  for (let i = 0; i < 3; i += 1) {
    const shelf = kit.shelf(layout.shelfLength);
    shelf.position.set(0, shelfYs[i], 0);
    shelf.userData.baseX = 0;
    group.add(shelf);
    shelves.push(shelf);
  }

  /* ---------------------------------------------------------------- */
  /* Lights                                                            */
  /* ---------------------------------------------------------------- */
  const signLight = new THREE.SpotLight(0xffc98a, 90, 9, 0.62, 0.5, 1.4);
  signLight.position.set(0, topY + 0.5, 2.2);
  signLight.target.position.set(0, signY, 0.2);
  signLight.castShadow = false;
  group.add(signLight, signLight.target);

  const neonLight = new THREE.PointLight(0x5fe6ff, 6, 4.5, 2);
  neonLight.position.set(-half - 0.35, shelfYs[1] + 0.5, 0.7);
  group.add(neonLight);

  const bulbLights: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i += 1) {
    const light = new THREE.PointLight(0xffb45e, 7, 5, 2);
    light.position.set(-layout.boothWidth * 0.32 + i * layout.boothWidth * 0.32, topY - 0.28, 0.85);
    group.add(light);
    bulbLights.push(light);
  }

  return { group, shelves, neonLight, bulbLights, signLight, backdrop };
}
