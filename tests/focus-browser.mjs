import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const ctx = await browser.newContext(),
    coach = await ctx.newPage(),
    athlete = await ctx.newPage();
  const errors = [];
  for (const page of [coach, athlete])
    page.on("pageerror", (e) => errors.push(e.message));
  const button = (page, name) =>
    page.getByRole("button", { name, exact: true });
  await athlete.setViewportSize({ width: 390, height: 844 });
  await athlete.goto(base + "/?demo&athlete");
  await athlete.getByLabel("Sport", { exact: true }).selectOption("Volleyball");
  await athlete
    .getByLabel("Age division", { exact: true })
    .selectOption("13 & Over");
  await athlete.getByRole("button", { name: /I want to get QUICKER/ }).click();
  await athlete
    .getByText("Auto-Generated Daily Workout", { exact: true })
    .waitFor();
  const first = athlete.locator(".focus-card").first();
  await first
    .getByRole("button", { name: /How-To/ })
    .first()
    .click();
  await first.locator(".focus-move ol li").first().waitFor();
  for (const check of await first.getByRole("checkbox").all())
    await check.check();
  await button(athlete, "Complete Workout").click();
  await button(athlete, "Workout complete").waitFor();
  await button(athlete, "Extend into a Full Program (2–6 Weeks)").click();
  await athlete.getByLabel("Weeks", { exact: true }).selectOption("3");
  await button(athlete, "Save to my calendar").click();
  await athlete.getByText("Auto-Generated Program", { exact: true }).waitFor();
  assert.ok(await button(athlete, "Workout complete").isDisabled());
  await athlete.reload();
  await button(athlete, "Workout complete").waitFor();
  assert.ok(
    await athlete.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await coach.goto(base + "/?demo");
  await button(coach, "Build a Program").first().click();
  await coach.getByRole("button", { name: /I want to get STRONGER/ }).click();
  await coach.getByLabel("Sport", { exact: true }).selectOption("Basketball");
  await coach.getByLabel("Weeks", { exact: true }).selectOption("6");
  await coach
    .getByLabel("Training days per week", { exact: true })
    .selectOption("5");
  await button(coach, "Generate program").click();
  assert.equal(
    await coach
      .locator("select")
      .filter({ has: coach.locator("option", { hasText: "Week 6" }) })
      .locator("option")
      .count(),
    30,
  );
  await coach.getByLabel("sets", { exact: true }).first().fill("2");
  await coach
    .getByRole("checkbox", { name: "Demo athlete", exact: true })
    .check();
  await button(coach, "Publish & Assign").click();
  await coach.getByText("Published to 1 athlete.").waitFor();
  await athlete.getByText("Coach-assigned workout", { exact: true }).waitFor();
  assert.ok(
    !(await athlete
      .getByText("Auto-Generated Program", { exact: true })
      .count()),
  );
  await button(athlete, "Grit Run PR & Leaderboard").click();
  await athlete
    .getByRole("heading", { name: "Grit Run Leaderboard" })
    .waitFor();
  await button(coach, "Launch Live Gym").click();
  await button(coach, "Generate 30-minute workout").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Daily goal, completion, extension, publishing, live calendar priority, leaderboard and TV launcher passed",
  );
} finally {
  await browser.close();
}
