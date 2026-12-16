import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = process.env.BASE_URL || "http://localhost:3000/";
  await page.goto(new URL("?adult", url).href);
  await page
    .getByRole("heading", { name: "Adult / Parent Daily Workout" })
    .waitFor();
  await page.getByRole("button", { name: "Start Gym TV" }).click();
  await page.clock.install();
  const display = page.locator(".gym-tv");
  assert.equal(await display.locator("output").innerText(), "0:30");
  await display.getByRole("button", { name: "Start", exact: true }).click();
  await page.clock.runFor(1100);
  await display.getByRole("button", { name: "Pause", exact: true }).click();
  const paused = await display.locator("output").innerText();
  await page.clock.fastForward(5000);
  assert.equal(await display.locator("output").innerText(), paused);
  await display.getByRole("button", { name: "Resume", exact: true }).click();
  await page.clock.fastForward(30000);
  await page.waitForFunction(
    () => document.querySelector(".gym-tv")?.dataset.phase === "Rest",
  );
  await page.clock.fastForward(20000);
  await page.waitForFunction(
    () => document.querySelector(".gym-tv")?.dataset.phase === "Work",
  );
  await page.clock.fastForward(640000);
  await display.getByRole("heading", { name: "Session complete" }).waitFor();
  await display.getByRole("button", { name: "Exit", exact: true }).click();
  await page.goto(new URL("?demo", url).href);
  await page
    .getByRole("button", { name: "Build a workout", exact: true })
    .first()
    .click();
  await page
    .locator("select")
    .filter({ has: page.locator("option", { hasText: "Volleyball" }) })
    .selectOption("Volleyball");
  await page
    .getByRole("button", { name: "Quick generate workout", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Launch Gym TV", exact: true })
    .click();
  await display.getByRole("button", { name: "Start", exact: true }).waitFor();
  assert.ok((await display.locator(".gym-how p").count()) === 3);
  assert.deepEqual(errors, []);
  console.log(
    "Adult daily, timer transitions and court workout launch passed.",
  );
} finally {
  await browser.close();
}
