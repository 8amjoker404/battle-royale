import { createServer } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
// Isolate one stationary opponent and a known house to repeat the same combat sequence.
const server = await createServer({
  server: { port: 5195 },
  plugins: [
    {
      name: "interior-test",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/game/run.js")) return;
        return code
          .replace(
            "renderer.setAnimationLoop(() => {",
            `
 phase="fight";pitch=-.05
 const home=map.houses[0]
 p.set(home.x,0,home.z+6.5)
 for(const a of players.slice(2)){a.hp=0;a.g.visible=a.bar.visible=false}
 players[1].p.set(home.x,0,home.z-6)
 players[1].cool=1000
 renderer.setAnimationLoop(() => {`,
          )
          .replace("const step = dt * speed", "const step = 0 * speed");
      },
    },
  ],
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1060, height: 600 },
    deviceScaleFactor: 0.65,
  });
  page.on("pageerror", console.error);
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByText("Continue").click();
  await page.getByText("Play", { exact: true }).click();
  await page.locator(".aim").waitFor();
  async function shot(name) {
    await page.waitForTimeout(650);
    await page.screenshot({ path: "/tmp/br-" + name + ".png" });
    console.log(name);
  }
  await page.keyboard.press("c");
  await page.locator("[aria-label=crouch][aria-pressed=true]").waitFor();
  await shot("squat");
  await page.keyboard.press("z");
  await page.locator("[aria-label=prone][aria-pressed=true]").waitFor();
  await shot("prone");
  await page.keyboard.press("z");
  await page.keyboard.down("ArrowUp");
  await page
    .locator('[aria-label="Med kit"].equipped').filter({hasText:/^2/})
    .waitFor({ timeout: 11000 });
  await page.keyboard.up("ArrowUp");
  await shot("inside");
  await page.mouse.click(530, 300);
  await page.locator(".impact").waitFor({ timeout: 5000 });
  assert.match(await page.locator(".impact").innerText(), /86 HP/);
  await shot("damage");
  await page.mouse.down();
  await page.getByText("Victory", { exact: true }).waitFor({ timeout: 15000 });
  console.log("victory");
} finally {
  await browser.close();
  await server.close();
}
