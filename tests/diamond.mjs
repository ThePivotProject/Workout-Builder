import assert from "node:assert/strict";
import { chromium } from "playwright";
import { groups } from "../src/diamond.js";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ignoreHTTPSErrors: true,
  });
  page.setDefaultTimeout(5000);
  const base = process.env.BASE_URL || "http://localhost:3075/";
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(base + "?demo");
  await click("Training hub");
  await click("Exercise Library");
  for (const group of Object.keys(groups)) {
    await page.getByLabel("Training category").selectOption(group);
    assert.ok(await page.locator("article").count());
  }
  await page
    .getByLabel("Training category")
    .selectOption("Speed & Acceleration");
  await page.getByLabel("Search exercises").fill("Falling start");
  await click("Add Falling start");
  await click("Edit exercises");
  await page.getByLabel("Distance per effort").fill("8 yd");
  await page.getByLabel("Coach note").fill("Ease down past the line.");
  await click("Session");
  await page.getByLabel("Training location").selectOption("Outside / At-Home");
  await click("Actions");
  await click("Approve & assign");
  await click("Approve for Demo athlete");
  await page.goto(base + "?demo&athlete");
  await page.getByRole("heading", { name: "Today’s Workout" }).waitFor();
  await click("View training");
  await page.getByLabel("Readiness").selectOption("Ready");
  await click("Training");
  await page.locator(".exercise .grow").click();
  await page.getByRole("dialog").getByText(/8 yd/).first().waitFor();
  await click("Close");
  await click("Mark complete");
  await page.getByText("Completion saved").waitFor();
  await page.reload();
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("wb-reports"))[0].body.done[0],
    ),
    "Completed",
  );
  console.log(
    "Mobile library, assignment, assigned distance, how-to and saved completion passed.",
  );
} finally {
  await browser.close();
}
