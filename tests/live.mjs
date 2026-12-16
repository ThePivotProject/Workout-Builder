import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const b = process.env.TEST_WEBKIT
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
try {
  const c = await b.newContext({ viewport: { width: 375, height: 667 } });
  const base = process.env.BASE_URL || "http://127.0.0.1:3062";
  const tv = await c.newPage();
  await tv.setViewportSize({ width: 1600, height: 900 });
  await tv.goto(base + "/?demoTV");
  await tv
    .locator("h1")
    .filter({ hasText: /\w{5} \w{5}/ })
    .waitFor();
  const code = await tv.locator("h1").innerText();
  const p = await c.newPage();
  p.setDefaultTimeout(4000);
  tv.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.addInitScript(() => {
    window.horns = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.horns.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  await p.goto(base);
  await click("Assigned workouts & coaching tools");
  await p.locator(".remote select").first().selectOption({ index: 1 });
  await p.locator(".remote select").nth(1).selectOption({ index: 1 });
  await p.getByText("Connect a separate TV wirelessly").click();
  await p.getByPlaceholder("Optional").fill(code);
  await p.getByPlaceholder("Athlete").fill("Ace");
  await click("Start session");
  await click("Test gym horn");
  await p.getByText("Test gym horn", { exact: true }).waitFor();
  assert.deepEqual(await p.evaluate(() => window.horns), [1.6]);
  await click("Start timer");
  await tv.getByText(/Ace/i).waitFor();
  await tv.screenshot({ path: "/tmp/tv.png" });
  await p.screenshot({ path: "/tmp/phone.png", fullPage: true });
  await click("Pause");
  await click("GRIT Run");
  await click("Ready & clear · Arm 3–10s");
  await click("Disarm");
  await click("GRIT Run");
  await click("Ready & clear · Arm 3–10s");
  await p.getByText("Finish run", { exact: true }).waitFor({ timeout: 12000 });
  assert.deepEqual(await p.evaluate(() => window.horns), [1.6, 1.6]);
  await click("Finish run");
  await click("Back to workout");
  await click("End & score");
  await tv.getByText("Connect from The GRIT Live").waitFor();
  async function rate(n) {
    for (const pillar of ["Growth", "Resilience", "Intent", "Teamwork"])
      await click(pillar + " " + n);
    await click("Lock my score");
  }
  await rate(4);
  await p.getByText(/Locked in/).waitFor();
  await p.goto(base + "/?athlete");
  await click("Athlete");
  await click("GRIT Score");
  await p.getByText("Growth", { exact: true }).waitFor();
  assert.equal(await p.locator("table").count(), 0);
  await rate(5);
  await p.getByText("80", { exact: true }).waitFor();
  await p.getByText("100", { exact: true }).waitFor();
  await click("Weekly");
  await p.getByText("Coach · 80").waitFor();
  await p.getByText("Athlete · 100").waitFor();
  console.log("TV pairing, run, teardown, private ratings passed");
} finally {
  await b.close();
}
