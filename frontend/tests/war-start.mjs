import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import * as T from "three";
import { island } from "../src/game/island.js";
import { fleet, scenery } from "../src/game/objects.js";
import { recordDeath } from "../src/game/career.js";
const scene = new T.Scene(),
  map = island(scene),
  props = scenery(scene, map),
  cars = fleet(scene, map, props);
const pos = new T.Vector3(0, 0, 93);
assert(cars.toggle(pos));
for (let i = 0; i < 80; i++) cars.drive(0.016, { x: 0, z: -1 }, pos, 0, false);
assert(pos.z < 88);
const fast = cars.active.speed;
for (let i = 0; i < 20; i++) cars.drive(0.016, { x: 0.6, z: 0 }, pos, 0, true);
assert(cars.active.speed < fast && cars.active.yaw > 0);
assert(!cars.toggle(pos));
const box = props.barriers[0],
  point = box.box.getCenter(new T.Vector3());
assert(map.blocked(point.x, point.z));
props.breakWood(box, 1);
assert.equal(box.hp, 2);
props.breakWood(box, 2);
assert(!map.blocked(point.x, point.z));
const log = [];
const dead = { i: 1, g: {}, bar: {} };
recordDeath(log, dead, { i: 0 }, 5);
recordDeath(log, dead, null, 6);
assert.equal(log.length, 1);
assert.equal(log[0].killer, "You");
console.log("Physics, destruction and event checks passed");
const server = await createServer({
  server: { port: 5199 },
  plugins: [
    {
      name: "scenario",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/game/run.js")) return;
        return code.replace(
          "renderer.setAnimationLoop(() => {",
          `
 phase='fight';p.set(2,0,92)
 for(const a of players.slice(1))a.cool=999
 window.testPhase=t=>{time=t}
 window.testFeed=()=>{recordDeath(log,players[2],players[1],time);recordDeath(log,players[3],null,time)}
 window.testShoot=()=>{shoot(me,chest(players[1]),players[1])}
 window.testDamage=()=>{damage(me,14);me.hurt=time;damageUntil=time+.42}
 window.testZone=()=>{p.set(130,0,130)}
 window.testExit=()=>{p.set(2,0,92);if(garage.active)garage.toggle(p)}
 window.testDeath=()=>{damage(me,100);recordDeath(log,me,players[1],time)}
 window.testEnd=()=>{for(const a of players.slice(1))recordDeath(log,a,me,time)}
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
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e);
    console.log(e);
  });
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text());
  });
  const shot = async (name) => {
    await page.waitForTimeout(530);
    await page.screenshot({ path: "/tmp/ws-" + name + ".png" });
    console.log(name);
  };
  await page.goto(server.resolvedUrls.local[0]);
  await page.getByText("Circuit", { exact: true }).tap();
  await shot("skin");
  await page.getByText("Continue").tap();
  await page.getByText("Play", { exact: true }).tap();
  await page.locator(".enter").tap();
  await page.locator(".speed").waitFor();
  await page.keyboard.down("w");
  await shot("buggy");
  await page.evaluate(() => window.testShoot());
  await shot("shoot");
  await page.evaluate(() => window.testDamage());
  await shot("damage");
  await page.evaluate(() => window.testZone());
  await page.locator(".zone-warning").waitFor();
  await shot("zone");
  await page.keyboard.up("w");
  await page.evaluate(() => {
    window.testPhase(14);
    window.testFeed();
  });
  await page.locator(".feed div").first().waitFor();
  await shot("rain");
  assert.match(await page.locator(".feed").textContent(), /NovaAtlasStormKite/);
  await page.evaluate(() => window.testExit());
  await page.evaluate(() => window.testPhase(37));
  await page.locator(".pulse").tap();
  await shot("night");
  await page.evaluate(() => window.testEnd());
  await page.getByText("Victory", { exact: true }).waitFor();
  assert.match(await page.locator("article").innerText(), /13 kills/i);
  await shot("result");
  await page.reload();
  await page.getByText("Customize").tap();
  await shot("progress");
  assert.equal(await page.evaluate(() => localStorage.warStartXP), "360");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
