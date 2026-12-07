export type LayoutId = "wide" | "tall" | "phone";

export interface SceneLayout {
  id: LayoutId;
  boothWidth: number;
  shelfLength: number;
  slots: number;
  cameraZ: number;
  cameraY: number;
  fov: number;
  shelfYs: [number, number, number];
  targetScale: number;
  bulbCount: number;
  awningPanels: number;
  shadowMapSize: number;
}

export function layoutFor(width: number, height: number): SceneLayout {
  const aspect = width / Math.max(1, height);
  if (aspect >= 1.15) {
    return {
      id: "wide",
      boothWidth: 4.9,
      shelfLength: 4.1,
      slots: 6,
      cameraZ: 4.8,
      cameraY: 1.68,
      fov: 44,
      shelfYs: [0.82, 1.52, 2.22],
      targetScale: 1,
      bulbCount: 26,
      awningPanels: 22,
      shadowMapSize: 1024,
    };
  }
  if (aspect >= 0.62) {
    return {
      id: "tall",
      boothWidth: 3.2,
      shelfLength: 2.7,
      slots: 5,
      cameraZ: 6.0,
      cameraY: 1.7,
      fov: 44,
      shelfYs: [0.98, 1.68, 2.34],
      targetScale: 0.95,
      bulbCount: 20,
      awningPanels: 17,
      shadowMapSize: 1024,
    };
  }
  return {
    id: "phone",
    boothWidth: 2.3,
    shelfLength: 1.95,
    slots: 4,
    cameraZ: 6.45,
    cameraY: 1.7,
    fov: 44,
    shelfYs: [0.98, 1.68, 2.34],
    targetScale: 0.88,
    bulbCount: 16,
    awningPanels: 13,
    shadowMapSize: 768,
  };
}

export function slotXs(layout: SceneLayout): number[] {
  const step = layout.shelfLength / Math.max(1, layout.slots - 1);
  return Array.from({ length: layout.slots }, (_, i) => -layout.shelfLength / 2 + i * step);
}
