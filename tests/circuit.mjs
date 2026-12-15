import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(6000);
  const base = process.env.BASE_URL || "http://127.0.0.1:3073/";
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).last();
  async function open(query, screen) {
    await page.goto(new URL(query, base).href);
    await page.locator(".profile").click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: screen, exact: true })
      .click();
  }
  await open("?demo", "GRIT Performance Circuit");
  await page.clock.install();
  await button("Start circuit / station").click();
  await page.clock.fastForward(2000);
  await button("Pause").click();
  assert.match(await page.locator('[aria-live="off"]').innerText(), /4:5/);
  await button("Reset station").click();
  await button("Start circuit / station").click();
  await page.clock.fastForward(300000);
  await page.getByText("Station complete.", { exact: false }).waitFor();
  for (const [phase, time] of [
    ["PRIME", "8:00"],
    ["REACT", "10:00"],
    ["BUILD", "12:00"],
    ["CONTROL", "10:00"],
    ["GET GRITTY", "10:00"],
    ["Recovery", "5:00"],
  ]) {
    await button("Next station").click();
    await page.getByRole("heading", { name: phase, exact: true }).waitFor();
    assert.equal(await page.locator('[aria-live="off"]').innerText(), time);
  }
  await page.setViewportSize({ width: 1920, height: 1080 });
  await button("Gym presentation").click();
  assert.equal(
    await button("Exit presentation").evaluate(
      (b) => getComputedStyle(b.closest("section")).position,
    ),
    "fixed",
  );
  await button("Exit presentation").click();
  await button("Gym setup").click();
  await page
    .locator('img[alt^="Annotated gym"]')
    .evaluateAll((images) => Promise.all(images.map((i) => i.decode())));
  assert.equal(await page.locator('img[alt^="Annotated gym"]').count(), 2);
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Challenge").click();
  const score = page.locator(".performance-circuit");
  await score.locator("select").first().selectOption({ index: 1 });
  for (let i = 1; i <= 5; i++)
    await score.locator("select").nth(i).selectOption(String(i));
  await button("Save score").click();
  await page.waitForFunction(() =>
    JSON.parse(localStorage.getItem("wb-metrics") || "[]").some(
      (r) => r.test === "circuit" && r.value === 15,
    ),
  );
  await open("?demo&athlete", "Performance metrics");
  await page
    .locator("select")
    .filter({ has: page.locator("option[value=circuit]") })
    .selectOption("circuit");
  await page
    .getByText(/Circuit v1 · 1\/2\/3\/4\/5/)
    .first()
    .waitFor();
  assert.equal(await button("Save score").count(), 0);
  console.log(
    "Circuit countdown, four stations, challenge, gym display, embedded photos, coach score and athlete history passed.",
  );
} finally {
  await browser.close();
}
