import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const browser = process.env.TEST_WEBKIT
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
  const base = process.env.BASE_URL || "http://localhost:3001";
  await page.route("**/auth/v1/**", (r) =>
    r.fulfill({
      json: {
        access_token: "test",
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "mock",
        user: { id: "test" },
      },
    }),
  );
  await page.route("**/rest/v1/rpc/**", (r) =>
    r.fulfill({
      json: {
        plans: [],
        assignments: [],
        reports: [],
        people: [],
        appointments: { unexpected: "invalid" },
      },
    }),
  );
  await page.goto(new URL("/?coach", base).href);
  await page.getByLabel("Coach email").fill("coach@example.org");
  await page.getByLabel("Password").fill("fictional-demo-pass");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByRole("heading", { name: "We couldn’t open this screen" })
    .waitFor();
  assert.equal(
    await page
      .getByRole("link", { name: "Open the backup version" })
      .getAttribute("href"),
    "./grit.html?coach",
  );
  assert.ok(await page.getByRole("button", { name: "Try again" }).isVisible());
  console.log("Rendering errors display a recovery screen");
} finally {
  await browser.close();
}
