import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [375, 667],
  ]) {
    const p = await browser.newPage({ viewport: { width, height } });
    p.setDefaultTimeout(3500);
    p.on("pageerror", (e) => console.error(e));
    await p.goto("http://localhost:5173/?demo");
    const tap = (s) => p.getByText(s, { exact: true }).first().click();
    await tap("Build Curated Plan");
    await p.evaluate(
      () =>
        (window.SpeechRecognition = window.webkitSpeechRecognition =
          class {
            start() {
              this.onresult({
                results: [
                  [
                    {
                      transcript:
                        "Softball pitcher. Strong quads, good upper body strength, weak hip mobility, stability isn't the greatest. Increase vertical jump, slow first step, two days a week, six weeks.",
                    },
                  ],
                ],
              });
              this.onend();
            }
            abort() {}
          }),
    );
    await p.locator(".cpVoice").click();
    assert.match(await p.locator("textarea").inputValue(), /pitcher/);
    const fit = async () => {
      assert(
        await p
          .locator(".cp")
          .evaluate((x) => x.scrollHeight <= x.clientHeight + 1),
      );
    };
    await fit();
    await tap("Hybrid");
    await tap("GENERATE CURATED PLAN");
    await fit();
    await tap("Learn & injury prevention");
    await fit();
    await tap("Back to plan");
    await tap("VIEW TODAY'S PLAN");
    await fit();
    assert.equal(await p.locator(".cpRow").count(), 5);
    await tap("30 min");
    await tap("START WORKOUT");
    await fit();
    await tap("Complete & next");
    await p.getByLabel("Back", { exact: true }).click();
    await tap("Save / Send to Athlete");
    await fit();
    assert.equal(
      await p.evaluate(() => localStorage.getItem("grit-curated-demo")),
      null,
    );
    await p.getByLabel("Coach note").fill("Stay strong!");
    await p.locator("#cpReady").check();
    await tap("Approve & Save Plan");
    await tap("○ Upcoming");
    const plan = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("grit-curated-demo")),
    );
    assert.equal(plan.days, 2);
    assert.equal(plan.weeks, 6);
    assert.equal(plan.note, "Stay strong!");
    assert.equal(plan.checks.length, 1);
    assert.equal(Object.keys(plan.grid).length, 12);
    await p.close();
  }
} finally {
  await browser.close();
}
