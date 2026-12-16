import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mixedSpace, strength, mechanics } from "../src/pillars.js";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ignoreHTTPSErrors: true,
  });
  const url = process.env.BASE_URL || "http://localhost:3081/";
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(url + "?demo");
  await click("Training hub");
  await click("Exercise Library");
  await page.getByLabel("Training pillar").selectOption(strength);
  await page
    .getByLabel("Movement or mechanical focus")
    .selectOption("Lower Pull/Hinge");
  await page.getByLabel("Search exercises").fill("Barbell Romanian deadlift");
  await click("Add Barbell Romanian deadlift");
  await click("Edit exercises");
  await page.getByLabel("Load / weight or RPE").fill("RPE 5");
  await page.getByLabel("Tempo", { exact: true }).fill("3-1-1");
  await click("Session");
  await page.getByLabel("Training location").selectOption(mixedSpace);
  await click("Training");
  await click("Add exercise");
  await page.getByLabel("Training pillar").selectOption(mechanics);
  await page
    .getByLabel("Movement or mechanical focus")
    .selectOption("Speed & Acceleration");
  await page.getByLabel("Search exercises").fill("Home to first");
  await click("Add Home to first run-through");
  await click("Actions");
  await click("Approve & assign");
  await click("Approve for Demo athlete");
  await page.goto(url + "?demo&athlete");
  await click("View training");
  await page.getByLabel("Readiness").selectOption("Ready");
  await click("Training");
  await page.locator(".exercise .grow").click();
  await page
    .getByRole("dialog")
    .getByText(/Load RPE 5.*Tempo 3-1-1/)
    .waitFor();
  const session = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("wb-assignments"))[0].body.sessions[0],
  );
  assert.deepEqual(
    session.items.map((x) => x.id),
    ["barbell-romanian-deadlift", "home-to-first-run-through"],
  );
  assert.equal(session.items[1].distance, "60 ft");
  console.log(
    "Verified mixed session assignment and athlete load, tempo and distance.",
  );
} finally {
  await browser.close();
}
