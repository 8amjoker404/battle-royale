import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({ server: { port: 5186 } });
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 660 },
    deviceScaleFactor: 0.55,
  });
  page.on("pageerror", console.error);
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  await page.goto(server.resolvedUrls.local[0]);
  const shot = async (n) => {
    await page.waitForTimeout(550);
    await page.screenshot({ path: "/tmp/br-" + n + ".png" });
    console.log(n);
  };
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await shot("look");
  await click("Female");
  await click("Next hair");
  await click("Continue");
  await shot("lobby");
  await click("Play");
  await page.waitForSelector(".jump");
  await shot("plane");
  await click("Jump");
  await shot("fall");
  await page
    .locator(".phase")
    .filter({ hasText: "glide" })
    .waitFor({ timeout: 60000 });
  await shot("glide");
  await page.waitForSelector(".aim", { timeout: 60000 });
  await page.keyboard.down("w");
  await shot("ground");
  await page.keyboard.up("w");
  await page.mouse.click(540, 320);
  await page.keyboard.press("Escape");
  await click("Resume");
  await page.getByText("Play again").waitFor({timeout:180000});
  await shot("result");
  await click("Play again");
  await page.waitForSelector(".jump");
  await click("Pause");
  await click("Leave match");
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Customize");
  await shot("mobile");
} finally {
  await browser.close();
  await server.close();
}
