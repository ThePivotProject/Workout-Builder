import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium", args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route("**/auth/v1/**", (route) => route.fulfill({ json: {
    access_token: "fixture", token_type: "bearer", expires_in: 3600,
    refresh_token: "fixture-refresh", user: { id: "coach", email: "coach@example.org" },
  } }));
  await page.route("**/rest/v1/rpc/**", (route) => route.fulfill({ json: {
    people: [], plans: [], assignments: [], reports: [], metrics: [], notes: [], appointments: [],
  } }));
  await page.goto((process.env.BASE_URL || "http://127.0.0.1:3110") + "/");
  await page.getByLabel("Email", { exact: true }).fill("coach@example.org");
  await page.getByLabel("Password", { exact: true }).fill("password");
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click();
  await page.getByRole("heading", { name: "Coach Today" }).waitFor();
  await page.getByRole("button", { name: "Launch Live Gym TV" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "Coach Today" }).waitFor();
  assert.equal(await page.getByLabel("Email", { exact: true }).count(), 0);
  console.log("Unified coach sign-in and restored Today landing passed with fixture Auth responses");
} finally {
  await browser.close();
}
