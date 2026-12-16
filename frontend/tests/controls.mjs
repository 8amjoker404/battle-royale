import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { direction, Motion } from "../src/game/motion.js";
for (const [code, x, z] of [
  ["Up", 0, -1],
  ["Down", 0, 1],
  ["Left", -1, 0],
  ["Right", 1, 0],
]) {
  assert.deepEqual(direction(new Set(["Arrow" + code])), {
    x,
    z,
    sprint: false,
  });
}
const m = new Motion();
const axis = direction(new Set(["ArrowUp", "ArrowRight", "ShiftLeft"]));
assert(Math.abs(Math.hypot(axis.x, axis.z) - 1) < 0.001);
for (let i = 0; i < 45; i++) m.step(1 / 60, 0, axis, false);
assert(Math.hypot(m.vx, m.vz) > 9.9);
for (let i = 0; i < 20; i++) m.step(1 / 60, 0, direction(new Set()), false);
assert(Math.hypot(m.vx, m.vz) < 0.02);
const server = await createServer({ server: { port: 5194 } });
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator(".rotate").waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  const shot = async (n) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: "/tmp/ctrl-" + n + ".png" });
    console.log(n);
  };
  await shot("lobby");
  await page.getByText("Continue").tap();
  await page.getByText("Play", { exact: true }).tap();
  await page.locator(".jump").tap();
  await page.keyboard.down("ArrowUp");
  await page.locator(".aim").waitFor({ timeout: 90000 });
  await page.keyboard.up("ArrowUp");
  const client = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) =>
    client.send("Input.dispatchTouchEvent", { type, touchPoints });
  const left = { id: 1, x: 110, y: 275 },
    right = { id: 2, x: 731, y: 299 };
  await touch("touchStart", [left, right]);
  await touch("touchMove", [
    { ...left, y: 215 },
    { ...right, x: 756 },
  ]);
  await page.locator(".sprinting").waitFor({ timeout: 2500 });
  await page.locator(".fire.pressed").waitFor({ timeout: 2500 });
  await shot("moving");
  await touch("touchEnd", []);
  await page
    .locator(".fire.pressed")
    .waitFor({ state: "detached", timeout: 2500 });
  await page.locator(".hop").tap();
  await shot("hop");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".rotate").waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator(".pause").tap();
  await page.getByText("Leave match").tap();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server.close();
}
