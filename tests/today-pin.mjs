import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/chromium", args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const base = process.env.BASE_URL || "http://127.0.0.1:3110";
  const empty = { plans: [], assignments: [], reports: [] };
  await page.addInitScript(() => localStorage.setItem("grit-family-device-v1", "device"));
  await page.route("**/rest/v1/rpc/**", async (route) => {
    const request = route.request().postDataJSON();
    let result = [];
    if (route.request().url().endsWith("grit_family")) {
      if (request.op === "login" || request.op === "claim") {
        assert.equal(request.code, "123456");
        result = { session: "family-session" };
      } else result = empty;
    }
    if (route.request().url().endsWith("grit_focus_today"))
      result = { day: "2026-12-16", profile: { sport: "Baseball", ageDivision: "13 & Over" }, rows: [], hold: false };
    await route.fulfill({ json: result });
  });
  await page.goto(base + "/");
  await page.getByRole("button", { name: "Use paired-device PIN" }).click();
  await page.getByLabel("Six-digit PIN", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "Today", exact: true }).waitFor();
  await page.goto(base + "/");
  await page.getByRole("heading", { name: "Today", exact: true }).waitFor();
  assert.equal(await page.getByLabel("Six-digit PIN").count(), 0);
  const invitation = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await invitation.route("**/rest/v1/rpc/**", async (route) => {
    const request = route.request().postDataJSON();
    let result = [];
    if (route.request().url().endsWith("grit_family"))
      result = request.op === "claim" ? { session: "family-session", device: "device" } : empty;
    if (route.request().url().endsWith("grit_focus_today"))
      result = { day: "2026-12-16", profile: {}, rows: [], hold: false };
    await route.fulfill({ json: result });
  });
  await invitation.goto(base + "/?family#invite=" + "a".repeat(64));
  await invitation.getByLabel("Six-digit PIN", { exact: true }).fill("123456");
  await invitation.getByLabel("Confirm PIN", { exact: true }).fill("123456");
  await invitation.getByRole("checkbox").check();
  await invitation.getByRole("button", { name: "Set PIN" }).click();
  await invitation.getByRole("heading", { name: "Today", exact: true }).waitFor();
  console.log("PIN sign-in, invitation redemption and paired-session restoration passed with fixture responses");
} finally {
  await browser.close();
}
