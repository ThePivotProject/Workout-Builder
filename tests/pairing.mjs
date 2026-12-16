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
  page.setDefaultTimeout(5000);
  const base = process.env.BASE_URL || "http://localhost:3000";
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const empty = { plans: [], assignments: [], reports: [] };
  let saved;
  let claimed = false;
  let assigned = 0;
  let weeklyChallenge = null;
  await page.route("**/auth/v1/**", (r) =>
    r.fulfill({
      json: {
        access_token: "test",
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "mock",
        user: { id: "demo" },
      },
    }),
  );
  await page.route("**/rest/v1/rpc/**", (r) => {
    const { op, credential } = r.request().postDataJSON();
    let json = empty;
    if (r.request().url().endsWith("grit_scores"))
      json = [
        {
          id: "score",
          coach: [4, 4, 4, 4],
          athlete: [3, 3, 3, 3],
          created: "2026-12-14T12:00:00Z",
        },
      ];
    if (r.request().url().endsWith("grit_challenge")) {
      const request = r.request().postDataJSON();
      if (request.payload?.op === "save") weeklyChallenge = request.payload;
      json = {
        week: "2026-12-14",
        team: request.target ? 2 : credential ? 1 : null,
        challenge: weeklyChallenge,
        members: [],
      };
    }
    if (r.request().url().endsWith("grit_profile")) {
      assert.equal(credential, "abc");
      saved = r.request().postDataJSON().payload;
      json = true;
    }
    if (op === "load" && saved) json = { ...empty, profile: saved };
    if (r.request().url().endsWith("grit_preview")) {
      assert.equal(r.request().postDataJSON().target, "test");
      json = {
        ...empty,
        profile: {
          name: "Example",
          walkupSong: "My song",
          focus: "Control under pressure",
        },
      };
    }
    if (op === "invite") json = "a".repeat(64);
    if (op === "assignments") {
      assert.equal(r.request().postDataJSON().target, "test");
      assigned++;
      json = true;
    }
    if (op === "load" && r.request().url().endsWith("grit_coach"))
      json = {
        ...empty,
        people: [{ name: "Example", id: "test", review: "check" }],
        appointments: [
          {
            athlete: "test",
            label: "Training",
            starts: new Date().toISOString(),
            ends: new Date(Date.now() + 3600000).toISOString(),
            place: "Gym",
          },
        ],
      };
    if (op === "claim") {
      assert.equal(credential, "a".repeat(64));
      claimed = true;
      json = { session: "abc", device: "fake-device" };
    }
    if (op === "login") {
      assert.equal(credential, "fake-device");
      json = { session: "def" };
    }
    if (r.request().url().endsWith("grit_training_roster"))
      json = [{ id: "test", name: "Example", sports: ["Softball"] }];
    if (r.request().url().endsWith("grit_workout_targets"))
      json = { people: [{ id: "test", name: "Example" }], unknown: 0 };
    if (r.request().url().endsWith("grit_publish_workout")) {
      const { expected_recipients, plan } = r.request().postDataJSON();
      assert.deepEqual(expected_recipients, ["test"]);
      assert.ok(plan.startDate && plan.sessions.length);
      assigned++;
      json = 1;
    }
    return r.fulfill({ json });
  });
  page.on("dialog", (d) => d.accept());
  await page.goto(new URL("/", base).href);
  await page.getByRole("link", { name: "Coach sign in" }).click();
  await page.getByLabel("Coach email").fill("coach@example.org");
  await page.getByLabel("Password").fill("fictional-demo-pass");
  await click("Sign in");
  await page.getByRole("heading", { name: "Today’s sessions" }).waitFor();
  await page
    .getByRole("button", { name: "Work with athlete", exact: true })
    .nth(1)
    .click();
  await page.getByText("Control under pressure").waitFor();
  assert.equal(await page.getByLabel("Choose athlete").inputValue(), "test");
  await click("Close");
  await click("Work with athlete");
  await page.getByLabel("Choose athlete").selectOption("test");
  await page.getByText("Control under pressure").waitFor();
  await click("Build a program for this athlete");
  assert.equal(await page.getByLabel("Program name").inputValue(), "Example");
  await click("Continue");
  await click("Continue");
  await click("Continue");
  await click("Generate program");
  await click("Actions");
  await click("Approve & assign");
  await click("Publish to 1 athlete");
  await page.getByText("Published to 1 athlete", { exact: true }).waitFor();
  assert.equal(assigned, 1);
  await click("Back");
  await click("Work with athlete");
  await page.getByLabel("Choose athlete").selectOption("test");
  await click("Build by block for this athlete");
  await page.getByLabel("Readiness").selectOption("Pain or injury");
  assert.ok(
    await page.getByRole("button", { name: "Use workout" }).isDisabled(),
  );
  await click("Close");
  await click("Back");
  await click("Work with athlete");
  await page.getByLabel("Choose athlete").selectOption("test");
  await click("Build a workout for this athlete");
  assert.equal(
    await page.getByLabel("Athlete or workout name").inputValue(),
    "Example",
  );
  await click("Build by block");
  await page.getByLabel("Readiness").selectOption("Pain or injury");
  assert.ok(
    await page.getByRole("button", { name: "Use workout" }).isDisabled(),
  );
  await page.getByLabel("Readiness").selectOption("Ready");
  await page.getByRole("button", { name: "Close" }).click();
  await click("Continue");
  await click("Continue");
  await click("Generate workout");
  await click("Actions");
  await click("Approve & assign");
  await page.getByRole("button", { name: /Approve for Example/ }).click();
  await page.getByText("Approved snapshot assigned").waitFor();
  assert.equal(assigned, 2);
  await click("Back");
  await click("Work with athlete");
  await page.getByLabel("Choose athlete").selectOption("test");
  await click("View athlete profile");
  await page.getByRole("heading", { name: "Example" }).waitFor();
  await page.getByText("My song").waitFor();
  assert.ok(
    await page.getByRole("button", { name: "Preview only" }).isDisabled(),
  );
  await click("Back");
  await page.getByText("Me 60 · Coach 80").waitFor();
  await page.getByText("TEAM We Are Bold").waitFor();
  await click("Exit preview");
  await click("Coach");
  await click("Team challenge");
  await page.getByLabel("Challenge name").fill("Teamwork challenge");
  await page
    .getByLabel("How to earn points")
    .fill("One point for each completed activity");
  await page.getByLabel("Team 1 points").fill("3");
  await page.getByLabel("Team 2 points").fill("2");
  await click("Save challenge and scores");
  assert.equal(weeklyChallenge.score1, 3);
  await page.keyboard.press("Escape");
  await click("Coach");
  await click("Family links");
  await click("Create link");
  const link = await page.getByLabel("Private invitation").inputValue();
  assert.ok(!link.includes("Example"));
  await page.goto(new URL("/?family", base).href);
  await click("Pair this device with an invitation");
  await page.getByLabel("Private invitation link").fill(link);
  await page.getByLabel("Six-digit PIN").fill("493716");
  await page.getByLabel("Confirm PIN").fill("493716");
  await page.getByRole("checkbox").check();
  await click("Set PIN");
  await page.getByText("Athlete hub").waitFor();
  await page.getByText("TEAM We Are Built").waitFor();
  await click("Team challenge");
  await page.getByText("Teamwork challenge").waitFor();
  await page.getByRole("heading", { name: "We Are Built" }).waitFor();
  await click("Explore");
  assert.ok(claimed);
  await page.locator(".tiles button").first().click();
  await click("Next Profile");
  await page.getByLabel("Display name").fill("Fictional");
  for (let i = 0; i < 3; i++) await click("Next Profile");
  await page.getByLabel("What’s your walk-up song?").fill("My walk-up song");
  await page
    .getByLabel("What’s something you’re proud of?")
    .fill("My teammates");
  await click("Next Profile");
  await page.getByLabel("Profile photo").setInputFiles("public/grit-180.png");
  await page.locator(".identity img[src^='data:']").waitFor();
  await click("Save profile");
  await page.getByText("Profile saved").waitFor();
  assert.match(saved.photo, /^data:image\/jpeg;base64,/);
  assert.equal(saved.walkupSong, "My walk-up song");

  assert.ok(!page.url().includes("invite"));
  await page.reload();
  await page.getByLabel("Six-digit PIN").fill("493716");
  await click("Sign in");
  await page.getByText("Athlete hub").waitFor();
  await page.getByRole("heading", { name: "Fictional" }).waitFor();
  console.log("Pairing UI passed with simulated API");
} finally {
  await browser.close();
}
