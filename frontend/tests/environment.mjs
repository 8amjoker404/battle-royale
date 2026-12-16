import { createServer } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import * as T from "three";
import { surface, height } from "../src/game/terrain.js";
const scene = new T.Scene();
surface(scene, Math.random);
const ground = scene.children.find((o) => o.geometry.name === "Sunset terrain");
const ray = new T.Raycaster();
for (const [cx, cz] of [
  [-32, 32],
  [37, 101],
  [-102, 36],
  [32, 24],
  [94, 94],
]) {
  for (let i = -15; i < 15; i += 0.86) {
    const x = cx + i,
      z = cz + Math.sin(i) * 2;
    ray.set(new T.Vector3(x, 15, z), new T.Vector3(0, -1, 0));
    assert(
      Math.abs(ray.intersectObject(ground)[0].point.y - height(x, z)) < 0.0001,
    );
  }
}
const server = await createServer({
  server: { port: 5197 },
  plugins: [
    {
      name: "effects-test",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/game/run.js")) return;
        return code.replace(
          "renderer.setAnimationLoop(() => {",
          `
 window.testMove=(x,z,y)=>{phase='fight';p.set(x,map.height(x,z),z);yaw=y;pitch=-.18;motion.vx=motion.vz=0}
 for(const a of players.slice(1)){a.cool=1000}
 renderer.setAnimationLoop(() => {`,
        );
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
    viewport: { width: 960, height: 520 },
    deviceScaleFactor: 0.8,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  await page.goto(server.resolvedUrls.local[0]);
  const shot = async (name) => {
    await page.screenshot({ path: "/tmp/war-start-" + name + ".png" });
    console.log(name);
  };
  await page.getByText("Continue").click();
  await page.getByText("Play", { exact: true }).click();
  await page.locator(".deploy").waitFor();
  await shot("loading");
  await page.locator(".jump").waitFor();
  await shot("flight");
  await page.evaluate(() => window.testMove(-32, 39, 0));
  await page.waitForTimeout(600);
  await shot("hill");
  await page.keyboard.down("w");
  await page.waitForTimeout(700);
  await shot("climb");
  await page.keyboard.up("w");
  await page.evaluate(() => window.testMove(-32, 39, Math.PI));
  await page.waitForTimeout(800);
  await shot("downhill");
  await page.evaluate(() => window.testMove(34, 36, 0));
  await page.keyboard.down("w");
  await page.waitForTimeout(820);
  await shot("water");
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.getByText("Leave match").click();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
