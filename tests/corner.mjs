import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({
    viewport: { width: 375, height: 667 },
    isMobile: true,
    hasTouch: true,
  });
  const base = process.env.BASE_URL || "http://127.0.0.1:3062/";
  p.setDefaultTimeout(4500);
  p.on("pageerror", console.error);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  async function snap(name) {
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({
      path: "/tmp/corner-" + name + ".png",
      fullPage: true,
    });
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollHeight <= innerHeight &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
  }
  await p.goto(base);
  await click("Coach");
  await click("Command Center");
  await p.getByLabel("Roster").selectOption({ index: 1 });
  for (const [kind, message] of [
    ["Private", "Only coach"],
    ["Progress", "Great balance. Keep trusting that first step."],
    ["Homework", "Review your movement cues"],
  ]) {
    await click("New note");
    await p.getByLabel("Entry type").selectOption(kind);
    await p.locator("textarea").fill(message);
    if (kind === "Homework") await snap("compose");
    await click("Review note");
    await click(kind === "Private" ? "Save privately" : "Publish to family");
    await p.getByText(message, { exact: true }).waitFor();
  }
  await click("Training");
  await snap("command");
  await p.goto(new URL("?athlete", base).href);
  await p.locator(".highlight").waitFor();
  await snap("home");
  await p.locator(".highlight").click();
  assert.equal(await p.getByText("Only coach").count(), 0);
  assert.ok(
    !(await p.locator(".corner select").first().innerText()).includes(
      "Private",
    ),
  );
  await click("Request modification");
  await p.getByText(/Response saved/).waitFor();
  await p.goto(base);
  await click("Coach");
  await click("Command Center");
  await click("Review");
  await p.getByText("Review your movement cues").waitFor();
  await click("Open athlete");
  await click("Scores");
  await snap("scores");
  console.log("Notes and homework passed");
} finally {
  await b.close();
}
