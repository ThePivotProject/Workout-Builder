import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const base = process.env.BASE_URL || "http://127.0.0.1:3110";
  await page.addInitScript(() => {
    navigator.share = async (value) => {
      window.sharedPlan = value;
    };
  });
  await page.goto(base + "/?demo");
  await page
    .getByRole("button", { name: "Generate & assign a program" })
    .click();
  await page.getByRole("button", { name: /I want to get FASTER/ }).click();
  await page
    .getByRole("button", { name: "Generate program", exact: true })
    .click();
  const overview = page.getByRole("region", { name: "Full Overview" });
  await overview.getByText("Weekly progression").waitFor();
  assert.equal(await overview.locator("details").count(), 12);
  await overview.getByText("How to:", { exact: false }).first().waitFor();
  await overview
    .getByRole("button", { name: "Share via Text / Messenger" })
    .click();
  assert.match(
    await page.evaluate(() => window.sharedPlan.text),
    /WEEKLY PROGRESSION/,
  );
  await overview.getByRole("button", { name: "Copy Formatted Text" }).click();
  assert.match(
    await page.evaluate(() => navigator.clipboard.readText()),
    /WEEKLY PROGRESSION/,
  );
  const downloadEvent = page.waitForEvent("download");
  await overview.getByRole("button", { name: "Download / Share File" }).click();
  const download = await downloadEvent;
  const html = await readFile(await download.path(), "utf8");
  assert.match(html, /data:image\/webp;base64/);
  assert.match(html, /How to:/);
  await page.goto(base + "/?demo");
  await page
    .getByRole("button", { name: "Generate & assign a workout" })
    .click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Generate workout", exact: true })
    .click();
  await page
    .getByRole("region", { name: "Full Overview" })
    .getByText("How to:", { exact: false })
    .first()
    .waitFor();
  await page
    .getByRole("region", { name: "Full Overview" })
    .getByRole("button", { name: "Copy Formatted Text" })
    .click();
  assert.match(
    await page.evaluate(() => navigator.clipboard.readText()),
    /How to:/,
  );
  await page.goto(base + "/?demo&athlete");
  await page.getByLabel("Sport", { exact: true }).selectOption("Baseball");
  await page
    .getByLabel("Age division", { exact: true })
    .selectOption("13 & Over");
  await page.getByRole("button", { name: /I want to get QUICKER/ }).click();
  await page
    .getByRole("region", { name: "Full Overview" })
    .getByText("How to:", { exact: false })
    .first()
    .waitFor();
  const bg = await page
    .locator(".ath-home")
    .evaluate((element) => getComputedStyle(element).backgroundImage);
  assert.match(bg, /athlete-home-background\.png/);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "Program overview, text copy, self-contained download, athlete overview and background passed",
  );
} finally {
  await browser.close();
}
