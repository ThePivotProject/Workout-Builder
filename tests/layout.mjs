import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  page.setDefaultTimeout(15000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  for (const width of [375, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(process.env.BASE_URL || "http://localhost:3000");
    async function shot(name) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: "/tmp/" + name + width + ".png" });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + width,
      );
    }
    await click("Training hub");
  await click("Build a workout");
    await shot("setup");
    await click("Continue");
    await click("Continue");
    await click("Generate workout");
    await shot("edit");
    await click("Back");
    await click("Exercise Library");
    await shot("library");
    await page.getByLabel("Search exercises").fill("Push-up");
    await page.locator("article .grow").first().click();
    await page.getByText(/photos pending/).waitFor();
    await shot("detail");
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
