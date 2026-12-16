import { chromium, webkit, devices } from "playwright";
import assert from "node:assert/strict";
const browser = process.env.TEST_WEBKIT
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
try {
  const page = await browser.newPage(
    process.env.TEST_WEBKIT
      ? { ...devices["iPhone 13"], viewport: { width: 844, height: 390 } }
      : { viewport: { width: 1280, height: 720 } },
  );
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install();
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000");
  await click("Assigned workouts & coaching tools");
  await page.locator(".remote select").first().selectOption({ index: 1 });
  await page.locator(".remote select").nth(1).selectOption({ index: 1 });
  assert.equal(await page.getByLabel("TV code").isVisible(), false);
  await click("Start session");
  await page.locator(".gym-display h1").getByText("Demo athlete").waitFor();
  assert.match(await page.locator(".gym-display time").innerText(), /ET$/);
  await page.clock.fastForward(120000);
  await page
    .locator(".gym-cheer")
    .getByText(/Demo athlete/)
    .waitFor();
  await click("Start timer");
  await click("Pause");
  await click("Add bonus points");
  await page.getByLabel("Bonus points").fill("5");
  await page.getByLabel("What earned the bonus?").fill("Great teamwork");
  await click("Award bonus");
  await page
    .locator(".gym-bonus")
    .getByText(/\+5.*Great teamwork/)
    .waitFor();
  await click("Undo last bonus");
  await page.locator(".gym-bonus").getByText(/\+0/).waitFor();
  await page.getByLabel("What earned the bonus?").fill("Great teamwork");
  await click("Award bonus");
  await page.locator(".gym-bonus").getByText(/\+5/).waitFor();
  await click("Back to session");
  await click("Score together");
  for (const pillar of ["Growth", "Resilience", "Intent", "Teamwork"])
    await click("Coach " + pillar + " 4");
  await click("Athlete ratings");
  for (const pillar of ["Growth", "Resilience", "Intent", "Teamwork"])
    await click("Athlete " + pillar + " 5");
  await page.getByRole("checkbox").check();
  await click("Save both ratings");
  await page
    .locator(".gym-score")
    .getByText(/Athlete 100 \/ Coach 80.*Bonus \+5/)
    .waitFor();
  await click("End & score");
  await page.getByText(/Session bonus · \+5/).waitFor();
  await page.getByText("With bonus").waitFor();
  await page.locator("table").getByText("85", { exact: true }).waitFor();
  await page.locator("table").getByText("105", { exact: true }).waitFor();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("demo-reflections")).length,
    ),
    1,
  );
  assert.deepEqual(errors, []);
  console.log("HDMI same-device display, encouragement and scoring passed");
} finally {
  await browser.close();
}
