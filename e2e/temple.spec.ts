import { expect, test, type Page } from "@playwright/test";

type DebugState = {
  ready: boolean;
  status: string;
  mode: string;
  score: number;
  best: number;
  streak: number;
  multiplier: number;
  fever: boolean;
  timeLeft: number;
  ammo: number;
  wave: number;
  waveScore: number;
  waveTarget: number;
  hits: number;
  shots: number;
  contextLost: boolean;
  geometries: number;
  textures: number;
  programs: number;
  calls: number;
  fps: number;
  layout: string;
  lives: number;
  shields: number;
};

declare global {
  interface Window {
    __templeStreet?: {
      ready: boolean;
      start: (mode?: "time" | "wave" | "endless") => void;
      restart: () => void;
      quit: () => void;
      pause: () => void;
      resume: () => void;
      togglePause: () => void;
      shoot: () => boolean;
      shootAt: (x: number, y: number) => boolean;
      shootTarget: (id: string) => boolean;
      targets: () => Array<{ id: string; kind: string; x: number; y: number; sx: number; sy: number; covered: boolean }>;
      state: () => DebugState;
      endRun: () => void;
      finish: () => void;
      loseContext: () => boolean;
      restoreContext: () => boolean;
      setTime: (seconds: number) => void;
      mute: (value: boolean) => void;
      step: (seconds?: number) => void;
    };
  }
}

async function waitReady(page: Page) {
  await page.waitForFunction(
    () => typeof window.__templeStreet !== "undefined" && window.__templeStreet.state().ready === true,
    undefined,
    { timeout: 90_000 },
  );
}

async function state(page: Page): Promise<DebugState> {
  return page.evaluate(() => window.__templeStreet!.state());
}

async function hitOne(page: Page): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const all = await page.evaluate(() => window.__templeStreet!.targets());
    const open = all.filter((target) => !target.covered);
    const targets = open.length > 0 ? open : all;
    if (targets.length === 0) {
      await page.evaluate(() => window.__templeStreet!.step(0.3));
      continue;
    }
    const target = targets[attempt % targets.length];
    const before = await state(page);
    await page.evaluate((id) => window.__templeStreet!.shootTarget(id), target.id);
    await page.evaluate(() => window.__templeStreet!.step(0.4));
    const after = await state(page);
    if (after.score > before.score) return true;
  }
  return false;
}

test.describe("Temple Street Shooter 3D", () => {
  test("loads, shoots, builds combos, pauses and mutes without console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await waitReady(page);

    await expect(page.getByTestId("title-screen")).toBeVisible();
    await expect(page.getByTestId("start-button")).toBeVisible();
    for (const mode of ["time", "wave", "endless"]) {
      await expect(page.getByTestId(`mode-${mode}`)).toBeVisible();
    }

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      innerWidth: window.innerWidth,
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.innerWidth + 1);
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.innerHeight + 1);

    const title = await state(page);
    expect(title.status).toBe("title");
    expect(title.geometries).toBeGreaterThan(0);
    expect(title.lives).toBeGreaterThan(0);

    await page.getByTestId("mode-time").click();
    await page.getByTestId("start-button").click();
    await page.waitForFunction(() => window.__templeStreet!.state().status === "playing");
    await expect(page.getByTestId("hud")).toBeVisible();

    expect(await hitOne(page)).toBe(true);
    expect(await hitOne(page)).toBe(true);
    expect(await hitOne(page)).toBe(true);
    const afterHits = await state(page);
    expect(afterHits.hits).toBeGreaterThanOrEqual(3);
    expect(afterHits.multiplier).toBeGreaterThanOrEqual(2);
    await expect(page.getByTestId("combo-badge")).toBeVisible();
    const hudScore = await page.getByTestId("hud-score").innerText();
    expect(Number(hudScore.replace(/,/g, ""))).toBeGreaterThan(0);

    await page.getByTestId("bar-pause").click();
    await expect(page.getByTestId("pause-overlay")).toBeVisible();
    expect((await state(page)).status).toBe("paused");
    await page.getByTestId("resume-button").click();
    await expect(page.getByTestId("pause-overlay")).toHaveCount(0);
    await page.waitForFunction(() => window.__templeStreet!.state().status === "playing");

    await page.getByTestId("bar-mute").click();
    await expect(page.getByTestId("bar-mute")).toHaveAttribute("aria-label", "開啟音效");
    await page.getByTestId("bar-mute").click();
    await expect(page.getByTestId("bar-mute")).toHaveAttribute("aria-label", "靜音");

    const playing = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(playing.scrollWidth).toBeLessThanOrEqual(playing.innerWidth + 1);
    expect(errors).toEqual([]);
  });

  test("wave ammo, WebGL recovery and the saved best score", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await waitReady(page);

    await page.getByTestId("mode-wave").click();
    await page.getByTestId("start-button").click();
    await page.waitForFunction(() => window.__templeStreet!.state().status === "playing");

    const before = await state(page);
    expect(before.mode).toBe("wave");
    expect(before.ammo).toBeGreaterThan(0);
    await page.evaluate(() => window.__templeStreet!.shoot());
    await page.evaluate(() => window.__templeStreet!.step(0.3));
    const spent = await state(page);
    expect(spent.ammo).toBe(before.ammo - 1);
    await expect(page.getByTestId("wave-panel")).toBeVisible();
    await expect(page.getByTestId("wave-progress")).toBeAttached();

    expect(await hitOne(page)).toBe(true);
    const beforeLoss = await state(page);

    expect(await page.evaluate(() => window.__templeStreet!.loseContext())).toBe(true);
    await page.waitForFunction(() => window.__templeStreet!.state().contextLost === true);
    expect(await page.evaluate(() => window.__templeStreet!.restoreContext())).toBe(true);
    await page.waitForFunction(() => window.__templeStreet!.state().contextLost === false, undefined, {
      timeout: 30_000,
    });
    await page.evaluate(() => window.__templeStreet!.step(0.4));
    const recovered = await state(page);
    expect(recovered.contextLost).toBe(false);
    expect(recovered.geometries).toBeGreaterThan(0);
    expect(await hitOne(page)).toBe(true);
    expect((await state(page)).score).toBeGreaterThanOrEqual(beforeLoss.score);

    await page.evaluate(() => window.__templeStreet!.endRun());
    await expect(page.getByTestId("result-screen")).toBeVisible();
    const finalScore = await page.getByTestId("final-score").innerText();
    expect(Number(finalScore.replace(/,/g, ""))).toBeGreaterThan(0);

    await page.getByTestId("result-quit-button").click();
    await expect(page.getByTestId("title-screen")).toBeVisible();
    const best = await page.getByTestId("best-wave").innerText();
    expect(Number(best.replace(/,/g, ""))).toBeGreaterThan(0);

    expect(errors).toEqual([]);
  });
});
