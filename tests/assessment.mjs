import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
  page.setDefaultTimeout(5000);
  const base = process.env.BASE_URL || "http://127.0.0.1:3062/";
  const click = (text) =>
    page.getByRole("button", { name: text, exact: true }).first().click();
  await page.goto(new URL("?athlete", base).href);
  await click("My check-in & progress");
  await page
    .getByLabel("Where’s your head today?")
    .selectOption("I’d like to talk");
  await click("Share check-in");
  await page.getByText("I’d like to talk", { exact: true }).waitFor();
  await page.goto(base);
  await click("Coach");
  await click("Command Center");
  await click("Check-ins");
  await page
    .getByLabel("Reply to athlete and family")
    .fill("Let's talk before training.");
  await click("Share reply");
  await page.getByText("Reply shared with family").waitFor();
  await page.goto(new URL("?athlete", base).href);
  await page.locator(".highlight").click();
  await page
    .getByText("Let's talk before training.", { exact: false })
    .first()
    .waitFor();
  await page.goto(base);
  await click("Training hub");
  await click("Build a workout");
  await click("Continue");
  await click("Continue");
  await click("Build by block");
  const before = await page
    .locator("dialog select")
    .evaluateAll((els) => els.map((e) => e.value));
  await click("Regenerate Main lift");
  const after = await page
    .locator("dialog select")
    .evaluateAll((els) => els.map((e) => e.value));
  assert.equal(after.filter((v, i) => v !== before[i]).length, 1);
  await click("Add second core");
  await page.locator("dialog select").last().selectOption({ index: 1 });
  await click("Move up");
  await click("Use workout");
  await click("Actions");
  await click("Save");
  await page.getByText("Plan saved").waitFor();
  console.log("Two-way check-in and independent block edits passed");
} finally {
  await browser.close();
}
