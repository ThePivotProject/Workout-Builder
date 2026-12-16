import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  const tv = await ctx.newPage(),
    page = await ctx.newPage(),
    errors = [];
  for (const p of [tv, page]) {
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(6000);
  }
  await tv.goto(base + "/?demoTV");
  await tv.waitForFunction(
    () =>
      document.querySelector(".broadcast h1")?.textContent.trim().length === 11,
  );
  const code = (await tv.locator(".broadcast h1").innerText()).replace(
    /\s+/g,
    "",
  );
  await page.clock.install();
  await page.goto(base + "/?demo");
  await page.getByRole("button", { name: "Launch Live Gym TV", exact: true }).click();
  const btn = (name) => page.getByRole("button", { name, exact: true });
  await page.getByLabel("Demo athlete", { exact: true }).check();
  await page
    .getByLabel("Demo athlete · Age division")
    .selectOption("12 & Under");
  await page.getByLabel("Sport", { exact: true }).selectOption("Basketball");
  await page.getByText("Pair a separate TV").click();
  await page.getByLabel("TV code").fill(code);
  await btn("Generate 30-minute workout").click();
  const move = await page.locator(".gym-floor h1").innerText();
  assert.equal(await tv.locator(".gym-floor h1").innerText(), move);
  await btn("Start").click();
  await page.clock.fastForward(8000);
  await btn("Trigger Grit Run Now").click();
  const progress = await page.locator(".gym-mast strong").innerText();
  await btn("Start run").click();
  await page.clock.fastForward(61230);
  await page.getByText("OVER TIME", { exact: true }).waitFor();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "grit-demo-run-attempts") {
        Storage.prototype.setItem = write;
        // The write landed, but confirmation was lost.
        write.call(this, key, value);
        throw Error("Connection interrupted");
      }
      return write.call(this, key, value);
    };
  });
  await btn("Stop run").click();
  await page.getByText("Upload failed · retry").waitFor();
  const stopped = await page.locator(".grit-scoreline strong").textContent();
  await btn("Retry upload").click();
  await page.getByText("Time Saved! · local demo", { exact: true }).waitFor();
  const duration = await page.locator(".grit-scoreline strong").textContent();
  assert.equal(duration, stopped);
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("grit-demo-run-attempts")).length,
    ),
    1,
  );
  assert.ok(parseFloat(duration) >= 61.23);
  assert.equal(await page.locator(".gym-mast strong").innerText(), progress);
  await tv.getByText("Time Saved! · local demo").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollHeight <= innerHeight + 2,
    ),
  );
  await btn("Resume workout").click();
  assert.equal(await page.locator(".gym-floor h1").innerText(), move);
  await btn("Pause").click();
  await btn("TV Clean Mode").click();
  assert.equal(await btn("Reset").count(), 0);
  await btn("TV Clean Mode").click();
  await btn("Reset").click();
  await btn("Generate 30-minute workout").click();
  await btn("Start").click();
  await page.clock.fastForward(16 * 60000);
  assert.equal(await btn("Start run").count(), 0);
  await page.clock.fastForward(10 * 60000);
  await btn("Start run").waitFor();
  await btn("Resume workout").click();
  await page.clock.fastForward(60000);
  assert.equal(await btn("Start run").count(), 0);
  await page.goto(base + "/?demo&athlete");
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Grit Run Leaderboard").click();
  await page
    .getByText("Your rank #1 · Your PR " + duration, { exact: true })
    .waitFor();
  await btn("13 & Over").click();
  await page.getByText("No times recorded yet.").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "HDMI, paired screen, automatic and manual takeover, overtime, resume and mobile PR passed",
  );
} finally {
  await browser.close();
}
