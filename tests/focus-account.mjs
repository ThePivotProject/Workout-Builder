import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(8000);
  const children = [
      { id: "first", name: "Alex" },
      { id: "second", name: "Sam" },
    ],
    targets = [];
  let enrolled = false,
    mail = false;
  await p.route("**/auth/v1/**", async (r) => {
    const url = new URL(r.request().url());
    if (url.pathname.endsWith("/otp")) {
      mail = true;
      assert.ok(url.searchParams.get("redirect_to").endsWith("?account"));
      return r.fulfill({ json: {} });
    }
    return r.fulfill({
      json: {
        access_token: "fixture",
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "fixture-refresh",
        user: { id: "parent", email: "parent@example.org" },
      },
    });
  });
  await p.route("**/rest/v1/rpc/**", async (r) => {
    const args = r.request().postDataJSON();
    if (r.request().url().endsWith("grit_coach"))
      return r.fulfill({ status: 403, json: { message: "Verified coach access required" } });
    if (r.request().url().endsWith("grit_household")) {
      if (args.op === "claim") {
        assert.equal(args.p.code, "MYCODE");
        enrolled = true;
      }
      return r.fulfill({ json: enrolled ? children : [] });
    }
    if (r.request().url().endsWith("grit_focus_today")) {
      targets.push(args.target);
      return r.fulfill({
        json: {
          day: "2026-12-16",
          hold: false,
          profile: {
            sport: args.target === "second" ? "Volleyball" : "Baseball",
            ageDivision: "13 & Over",
          },
          rows: [],
        },
      });
    }
    return r.fulfill({ json: [] });
  });
  const base = process.env.BASE_URL || "http://127.0.0.1:3109";
  await p.goto(base + "/?account");
  await p.getByRole("button", { name: "Email link", exact: true }).click();
  await p.getByLabel("Email", { exact: true }).fill("parent@example.org");
  await p.getByRole("button", { name: "Send sign-in link" }).click();
  await p.getByText("Open the sign-in link in this browser.").waitFor();
  assert.ok(mail);
  await p.getByRole("button", { name: "Sign in", exact: true }).first().click();
  await p.getByLabel("Password", { exact: true }).fill("fixture-password");
  await p.getByRole("button", { name: "Sign in", exact: true }).last().click();
  await p.getByLabel("Team join code").fill("MYCODE");
  await p.getByRole("button", { name: "Join team" }).click();
  await p.getByLabel("Active athlete").selectOption("first");
  await p.getByText("What's your focus today?", { exact: false }).waitFor();
  await p.getByLabel("Active athlete").selectOption("second");
  await p.waitForFunction(() => document.body.textContent.includes("Today"));
  await p.waitForTimeout(300);
  await p.reload();
  await p.getByLabel("Active athlete").waitFor();
  assert.ok(targets.includes("first") && targets.includes("second"));
  console.log(
    "Email link request, account login, team claim and sibling switch passed with fixture Auth responses",
  );
} finally {
  await browser.close();
}
