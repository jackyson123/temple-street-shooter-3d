import { chromium, expect, test, type Page } from "@playwright/test";
import fs from "node:fs";

async function waitReady(page: Page) {
  await page.waitForFunction(
    () => typeof window.__templeStreet !== "undefined" && window.__templeStreet.state().ready === true,
    undefined,
    { timeout: 90_000 },
  );
}

async function play(page: Page) {
  await page.getByTestId("start-button").click();
  await page.waitForFunction(() => window.__templeStreet!.state().status === "playing");
  for (let i = 0; i < 3; i += 1) {
    const targets = await page.evaluate(() => window.__templeStreet!.targets().filter((t) => !t.covered));
    if (targets.length === 0) break;
    const target = targets[i % targets.length];
    await page.mouse.move(target.sx, target.sy);
    await page.evaluate((id) => window.__templeStreet!.shootTarget(id), target.id);
    await page.evaluate(() => window.__templeStreet!.step(0.4));
  }
  await page.evaluate(() => window.__templeStreet!.step(2.6));
  await page.waitForTimeout(400);
}

test("capture desktop screenshots", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop capture");
  test.setTimeout(180_000);
  fs.mkdirSync("/workspace/downloads", { recursive: true });

  await page.goto("/");
  await waitReady(page);
  await page.evaluate(() => window.__templeStreet!.step(0.8));
  await page.waitForTimeout(600);
  await page.screenshot({ path: "/workspace/downloads/temple-street-shooter-3d-title.png" });

  await play(page);
  await page.screenshot({ path: "/workspace/downloads/temple-street-shooter-3d-desktop.png" });
});

test("capture mobile screenshot in its own browser", async ({}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "runs once");
  test.setTimeout(180_000);

  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:" + (process.env.PW_PORT ?? "3410") + "/");
    await waitReady(page);
    await play(page);
    const state = await page.evaluate(() => window.__templeStreet!.state());
    expect(state.contextLost).toBe(false);
    await page.screenshot({ path: "/workspace/downloads/temple-street-shooter-3d-mobile.png" });
  } finally {
    await browser.close();
  }
});
