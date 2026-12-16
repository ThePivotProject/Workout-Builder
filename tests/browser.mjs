import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", console.error);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://localhost:3000");
  await click("Training hub");
  assert.ok(
    await page.locator(".logo img").evaluate((img) => img.naturalWidth > 0),
  );
  for (const width of [1440, 820, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "/tmp/grit" + width + ".png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await click("Build a workout");
  await page.getByLabel("Athlete or workout name").fill("Test");
  await click("Continue");
  await click("Continue");
  await click("Generate workout");
  await click("Full workout preview");
  const fullList = page.locator(".full-workout-preview .preview-cards article");
  assert.ok((await fullList.count()) > 1);
  assert.ok(await fullList.first().innerText());
  await click("Edit exercise by exercise");
  const cards = page.locator(".exercise");
  console.log("generated", await page.locator(".paging select option").count());
  const n = await page.locator(".paging select option").count();
  await click("Remove");
  assert.equal(await page.locator(".paging select option").count(), n - 1);
  await click("Add exercise");
  await page.locator("dialog button[aria-label^='Add ']:enabled").first().click();
  assert.equal(await page.locator(".paging select option").count(), n);
  await click("Move down");
  await click("Swap");
  await page.locator("dialog article button:last-child").first().click();
  await click("SCALE IT BACK");
  await page.getByLabel("Coach note").first().fill("Check form");
  await click("Save");
  await page.getByText("Plan saved").waitFor();
  await page.reload();
  await click("Training hub");
  await click("Saved Workouts");
  await page.locator(".entry").click();
  await click("Actions");
  await click("Extend to program");
  await click("Continue");
  await page.getByLabel("Duration").selectOption("45");
  await click("Continue");
  await click("Continue");
  await click("Generate program");
  await click("Edit exercises");
  await click("Next Exercise");
  assert.equal(
    await page.getByLabel("Coach note").first().inputValue(),
    "Check form",
  );
  await click("Schedule");
  await click("Week 2");
  await click("Actions");
  await click("Save");
  const downloaded = page.waitForEvent("download");
  await click("Export");
  const plan = JSON.parse(
    await (
      await import("fs/promises")
    ).readFile(await (await downloaded).path()),
  );
  assert.equal(plan.sessions.length, 8);
  await page.pdf({ path: "/tmp/grit.pdf" });
  await click("Approve & assign");
  await click("Approve for Demo athlete");
  await click("Coach");
  await click("Work with athlete");
  await page.getByLabel("Choose athlete").selectOption("Demo athlete");
  await click("See athlete home");
  await click("View training");
  await click("View training");
  await page.getByLabel("Readiness").selectOption("Ready");
  await click("Start guided workout");
  await click("Decline");
  await click("Stop · Pain or injury");
  assert.ok(
    await page.getByRole("button", { name: "Send check-in" }).isDisabled(),
  );
  assert.equal(
    await page.evaluate(() => localStorage.getItem("wb-reports")),
    null,
  );
  await click("Exit preview");
  await click("Coach");
  await click("Switch to athlete demo");
  await click("View training");

  await page.getByLabel("Readiness").selectOption("Ready");
  await click("Training");
  await page.getByLabel("Response").first().selectOption("Completed");
  await click("Next Exercise");
  await page.getByLabel("Response").first().selectOption("Declined");
  await click("Report");
  await page
    .getByLabel("Feedback or modification request")
    .fill("Need an alternative");
  await click("Send check-in");
  await page.getByText(/Need an alternative/).waitFor();
  await page.getByText(/Completed/).waitFor();
  await page.getByText(/Declined/).waitFor();
  await click("View training");
  await page.getByLabel("Readiness").selectOption("Pain or injury");
  await click("Training");
  await page.getByText("Check readiness under Session before training.").waitFor();
  assert.ok(await page.getByLabel("Response").first().isDisabled());
  await click("Report");
  await click("Send check-in");
  await page.getByText(/Session 1 · Pain/).waitFor();
  console.log("passed");
} finally {
  await browser.close();
}
