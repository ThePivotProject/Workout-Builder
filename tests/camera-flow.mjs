import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(5000);
  page.on("dialog", (dialog) => dialog.accept());
  const base = process.env.BASE_URL || "http://localhost:3062/";
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  async function open(query) {
    await page.goto(new URL(query, base).href);
    await page.locator(".profile").click();
    await button("Performance metrics").click();
  }
  await open("?demo");
  for (const [test, cm, expected] of [
    ["firstStep", 25, 2],
    ["firstStep", 50, 4],
    ["vertical", 0, 12.065],
    ["broad", 254, 100],
    ["birdDog", 0, 7],
    ["hipVideo", 25, 2],
  ]) {
    await page
      .locator("select")
      .filter({ has: page.locator("option[value=firstStep]") })
      .selectOption(test);
    await button("Record result").click();
    await page.locator("summary").click();
    if (cm) await page.getByLabel("Measured distance (cm)").fill(String(cm));
    if (["firstStep", "vertical", "hipVideo"].includes(test)) {
      await page.getByLabel("Elapsed frame intervals").fill("120");
      await page.getByLabel("Original capture rate (fps)").fill("240");
    }
    if (test === "birdDog") {
      await page.getByLabel("Left leg clean hold (s)").fill("9");
      await page.getByLabel("Right leg clean hold (s)").fill("7");
    }
    await page.getByLabel("Age in years").fill("14");
    await page.getByRole("button", { name: /Use calculated result/ }).click();
    assert.ok(
      Math.abs(
        Number(await page.locator("#metric-result").inputValue()) - expected,
      ) < 0.002,
    );
    await button("Save result").click();
    await page
      .getByText("Compared using Camera v1", { exact: false })
      .first()
      .waitFor();
  }
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("wb-metrics")).filter(
          (row) => row.test === "firstStep",
        ).length,
    ),
    2,
  );
  await open("?demo&athlete");
  await page
    .locator("select")
    .filter({ has: page.locator("option[value=firstStep]") })
    .selectOption("firstStep");
  await page.getByText(/4 m\/s² · You/).waitFor();
  assert.equal(await page.locator("li").filter({ hasText: "Rank" }).count(), 1);
  console.log(
    "Five camera calculations, six saves and athlete personal best verified",
  );
} finally {
  await browser.close();
}
