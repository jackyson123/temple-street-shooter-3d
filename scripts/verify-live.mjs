import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "https://temple-street-shooter-3d.vercel.app";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(error.message));

await page.goto(url, { waitUntil: "load", timeout: 90_000 });
await page.waitForFunction(
  () => typeof window.__templeStreet !== "undefined" && window.__templeStreet.state().ready === true,
  undefined,
  { timeout: 90_000 },
);
const title = await page.evaluate(() => window.__templeStreet.state());

await page.getByTestId("start-button").click();
await page.waitForFunction(() => window.__templeStreet.state().status === "playing");
const targets = await page.evaluate(() => window.__templeStreet.targets().filter((t) => !t.covered));
await page.mouse.move(targets[0].sx, targets[0].sy);
await page.mouse.click(targets[0].sx, targets[0].sy);
await page.evaluate(() => window.__templeStreet.step(0.6));
const after = await page.evaluate(() => window.__templeStreet.state());

console.log(JSON.stringify({
  url,
  title: { status: title.status, lives: title.lives, geometries: title.geometries },
  play: { score: after.score, hits: after.hits, status: after.status, contextLost: after.contextLost },
  errors,
}, null, 2));
await browser.close();
if (errors.length > 0 || after.hits < 1) process.exit(1);
