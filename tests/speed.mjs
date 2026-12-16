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
  p.setDefaultTimeout(5000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:3062");
  await click("Training hub");
  await click("Build a workout");
  await click("Speed & plyos");
  await p.getByRole("checkbox").check();
  await p.screenshot({ path: "/tmp/speed.png" });
  const fits = async () =>
    assert.ok(
      await p
        .locator("dialog")
        .evaluate(
          (d) =>
            d.scrollHeight <= d.clientHeight && d.scrollWidth <= d.clientWidth,
        ),
    );
  await fits();
  await click("Next Collection");
  await fits();
  await p.getByRole("button", { name: /Turn and chase/i }).click();
  await click("Actions");
  await click("Save");
  await p.getByText("Plan saved").waitFor();
  await p.reload();
  await click("The GRIT Live");
  await p.locator(".remote select").first().selectOption({ index: 1 });
  assert.ok(
    (await p.locator(".remote select").nth(1).innerText()).includes(
      "Turn and chase",
    ),
  );
  console.log("Speed collection to saved live workout passed");
} finally {
  await b.close();
}
