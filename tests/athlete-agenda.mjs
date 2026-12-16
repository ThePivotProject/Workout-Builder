import assert from "node:assert/strict";
import { chromium } from "playwright";
import { build } from "../src/program.js";
import { initial } from "../src/workout.js";
import { today } from "../src/dates.js";
import { byId } from "../src/library.js";
import { prescription } from "../src/rules.js";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ignoreHTTPSErrors: true,
  });
  page.setDefaultTimeout(7000);
  const url = process.env.BASE_URL || "http://localhost:3082/";
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(url + "?demo");
  const assignments = ["In-Facility", "Outside / At-Home"].map(
    (location, i) => {
      const body = build(initial, false, null, true);
      body.name = i ? "Home strength" : "Gym strength";
      body.startDate = today();
      body.sessions[0].location = location;
      body.sessions[0].items = [
        prescription(byId["bodyweight-squat"], initial),
      ];
      return { id: "fixture-" + i, athlete: "Demo athlete", body };
    },
  );
  await page.evaluate(
    (rows) => localStorage.setItem("wb-assignments", JSON.stringify(rows)),
    assignments,
  );
  for (const row of assignments) {
    await page.goto(url + "?demo&athlete");
    const week = page.locator(".ath-agenda section").nth(1);
    assert.ok((await week.boundingBox()).y < 844);
    await week.getByRole("button", { name: new RegExp(row.body.name) }).click();
    await page
      .getByRole("button", { name: /Bodyweight squat.*How to/ })
      .click();
    const dialog = page.getByRole("dialog");
    assert.equal(await dialog.locator("ol li").count(), 3);
    assert.match(await dialog.innerText(), /sets.*reps/);
    await click("Close");
    await page.getByLabel("Readiness").selectOption("Ready");

    await click("Mark complete");
    await page.getByText("Completion saved").waitFor();
  }
  await page.goto(url + "?demo&athlete");
  assert.equal(
    await page
      .locator(".ath-agenda section")
      .nth(1)
      .getByText("Completed", { exact: true })
      .count(),
    2,
  );
  await page.goto(url + "?demo");
  await page.locator(".profile").click();
  await click("Assignments");
  for (let i = 0; i < 2; i++) {
    if (i) await click("Next Assignment");
    await page
      .getByText("Bodyweight squat Completed", { exact: true })
      .waitFor();
    assert.ok(
      (await page.locator("main").innerText()).includes(
        assignments[i].body.sessions[0].location,
      ),
    );
  }
  console.log(
    "Both locations, workout instructions, athlete checkoffs and coach reports passed.",
  );
} finally {
  await browser.close();
}
