import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await b.newPage({
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e));
  page.setDefaultTimeout(6000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(
    new URL("?athlete", process.env.BASE_URL || "http://localhost:3000").href,
  );
  const check = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "/tmp/ath-" + name + ".png",
      fullPage: true,
    });
    if (name !== "home" && name !== "build")
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollHeight - innerHeight,
        ),
        0,
        name,
      );
  };
  await page.getByText("Athlete hub").waitFor();
  await click("My progress");
  await page.getByText("LAST 14 DAYS", { exact: false }).waitFor();
  await click("This week");
  await page.getByText("Your week ahead").waitFor();
  await click("Team challenge");
  await page.getByText("Your coach will add you to a team.").waitFor();
  await click("Explore");
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
      `home fits ${width}px screen`,
    );
    for (const button of await page.locator(".ath-home .tiles button").all())
      assert.ok((await button.boundingBox()).height >= 44, "touch target");
  }
  await page.setViewportSize({ width: 375, height: 667 });
  await check("home");
  for (const tab of ["Explore", "My progress", "This week", "Team challenge"]) {
    await click(tab);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      375,
      `${tab} fits width`,
    );
  }
  await click("Explore");
  assert.ok(
    (await page.locator("link[rel=manifest]").getAttribute("href")).endsWith(
      "athlete.webmanifest",
    ),
  );
  await page.locator(".tiles button").first().click();
  await check("build");
  await click("Next Profile");
  await page.getByLabel("Display name").fill("Jordan");
  await click("Next Profile");
  await click("Next Profile");
  await page.getByPlaceholder(/sprint/).fill("Sprint trial");
  await click("Add entry");
  await click("Save profile");
  await page.reload();
  await page.getByText("Jordan").waitFor();
  await click("View training");
  await click("W3");
  await check("train");
  await click("Back");
  await page.locator(".tiles button").nth(2).click();
  await check("learn");
  for (const sport of ["softball", "baseball", "speed"]) {
    await page.locator(".learn select").nth(0).selectOption(sport);
    const movements = await page
      .getByLabel("Movement")
      .locator("option")
      .allTextContents();
    for (const movement of movements) {
      await page.getByLabel("Movement").selectOption(movement);
      await page.locator(".figure img").evaluate((img) => img.decode());
      await page.locator(".learn select").nth(2).selectOption({ index: 1 });
      await click("Next Lesson");
    }
  }
  await click("Back");
  await click("Family view");
  assert.equal(await page.getByText("View training").count(), 0);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
