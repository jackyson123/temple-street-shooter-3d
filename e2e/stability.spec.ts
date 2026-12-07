import { expect, test } from "@playwright/test";

test("120-second WebGL stability with continuous shooting", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the long stability run only needs one viewport");
  test.setTimeout(220_000);

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await page.waitForFunction(
    () => typeof window.__templeStreet !== "undefined" && window.__templeStreet.state().ready === true,
    undefined,
    { timeout: 90_000 },
  );
  await page.getByTestId("mode-endless").click();
  await page.getByTestId("start-button").click();
  await page.waitForFunction(() => window.__templeStreet!.state().status === "playing");

  const started = Date.now();
  let shots = 0;
  while (Date.now() - started < 8_000) {
    const targets = await page.evaluate(() => window.__templeStreet!.targets());
    if (targets.length > 0) {
      await page.evaluate((id) => window.__templeStreet!.shootTarget(id), targets[shots % targets.length].id);
      await page.evaluate(() => window.__templeStreet!.step(0.25));
      shots += 1;
    }
    await page.waitForTimeout(120);
  }

  const baseline = await page.evaluate(() => window.__templeStreet!.state());
  expect(baseline.contextLost).toBe(false);
  expect(baseline.geometries).toBeGreaterThan(0);

  let checks = 0;
  while (Date.now() - started < 120_000) {
    const targets = await page.evaluate(() => window.__templeStreet!.targets());
    if (targets.length > 0) {
      await page.evaluate((id) => window.__templeStreet!.shootTarget(id), targets[shots % targets.length].id);
      await page.evaluate(() => window.__templeStreet!.step(0.25));
      shots += 1;
    }
    if (checks % 10 === 0) {
      const live = await page.evaluate(() => window.__templeStreet!.state());
      expect(live.contextLost).toBe(false);
      expect(live.status).toBe("playing");
    }
    checks += 1;
    await page.waitForTimeout(140);
  }

  const final = await page.evaluate(() => window.__templeStreet!.state());
  expect(final.contextLost).toBe(false);
  expect(final.geometries - baseline.geometries).toBeLessThanOrEqual(30);
  expect(final.textures - baseline.textures).toBeLessThanOrEqual(8);
  expect(final.programs - baseline.programs).toBeLessThanOrEqual(6);
  expect(final.score).toBeGreaterThan(0);
  expect(shots).toBeGreaterThan(30);
  expect(errors).toEqual([]);

  console.log("stability", {
    seconds: Math.round((Date.now() - started) / 1000),
    shots,
    score: final.score,
    geometries: `${baseline.geometries} -> ${final.geometries}`,
    textures: `${baseline.textures} -> ${final.textures}`,
    programs: `${baseline.programs} -> ${final.programs}`,
    fps: final.fps,
  });
});
