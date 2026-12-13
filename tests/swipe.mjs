import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    page.setDefaultTimeout(5000);
    const cdp = await page.context().newCDPSession(page);
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const check = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      const extra = await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      console.log(width, name, extra);
      assert.equal(extra, 0, name + " " + width);
      await page.screenshot({
        path: "/tmp/" + name + "-" + width + ".png",
        fullPage: true,
      });
    };
    await page.goto(process.env.BASE_URL || "http://localhost:3000");
    await page.getByText("Training hub").waitFor();
    await check("home");
    const icon = await page
      .locator('link[rel="apple-touch-icon"]')
      .evaluate((el) => el.href);
    assert.equal((await page.request.get(icon)).status(), 200);
    await page.evaluate(() =>
      Object.defineProperty(navigator, "share", {
        value: async (data) => (window.shared = data),
      }),
    );
    await click("Add to Home Screen");
    await page
      .getByRole("dialog")
      .getByText(/Safari/)
      .waitFor();
    await page.screenshot({ path: "/tmp/install-" + width + ".png" });
    await click("Share app link");
    assert.deepEqual(await page.evaluate(() => window.shared), {
      title: "GRIT",
      url: new URL("./", page.url()).href,
    });
    await click("Close");
    assert.ok(
      await page
        .locator(".stadium img")
        .evaluate(
          (img) =>
            img.complete &&
            img.naturalWidth > 0 &&
            img.currentSrc.endsWith("earned.webp"),
        ),
    );
    await click("Build a workout");
    await check("profile");
    const rect = await page.locator(".setup section").boundingBox();
    for (const [type, delta] of [
      ["touchStart", 0],
      ["touchMove", -60],
      ["touchMove", -110],
      ["touchEnd", 0],
    ])
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [{ x: rect.x + 6, y: rect.y + 180 + delta }],
      });
    await page.getByText(/Training goals/).waitFor();
    await check("goals");
    await click("Continue");
    await check("ready");
    await click("Generate workout");
    await check("phase");
    await click("Edit exercises");
    await check("exercise");
    await click("Actions");
    await click("Extend to program");
    for (let i = 0; i < 3; i++) await click("Continue");
    await page.getByLabel("Weeks").selectOption("6");
    await page.getByLabel("Sessions per week").selectOption("4");
    await check("weeks");
    await click("Generate program");
    await click("Schedule");
    await check("schedule");
    await click("Back");
    await click("Exercise Library");
    await check("catalog");
    await page.getByLabel("Jump to Results").selectOption({
      index: (await page.locator(".paging option").count()) - 1,
    });
    assert.ok((await page.locator("article").count()) > 0);
    await page.close();
  }
} finally {
  await browser.close();
}
