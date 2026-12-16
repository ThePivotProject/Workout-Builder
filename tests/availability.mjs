import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.BASE_URL || "http://127.0.0.1:3062/";
try {
  for (const path of ["grit.html", ""]) {
    await Promise.all(
      [
        ["?coach", "Coach email"],
        ["?family", "Six-digit PIN"],
        ["?account", "Create account"],
        ["", "Welcome to The GRIT"],
        ["?athlete", "Six-digit PIN"],
        ["?demo", "Generate 30-minute workout"],
        ["?demo&athlete", "Athlete hub"],
      ].map(async ([route, expected]) => {
        const p = await b.newPage({
          ignoreHTTPSErrors: true,
          viewport: { width: 390, height: 844 },
        });
        try {
          const response = await p.goto(new URL(path + route, base).href, {
            waitUntil: "domcontentloaded",
          });
          assert.ok(
            response.ok() && (await response.body()).length > 0,
            "Empty document " + path + route,
          );
          await p
            .getByText(expected, { exact: false })
            .first()
            .waitFor({ timeout: 10000 });
          await p.evaluate(() =>
            Promise.all([...document.images].map((i) => i.decode())),
          );
          assert.equal(
            await p.evaluate(() =>
              getComputedStyle(document.documentElement)
                .getPropertyValue("--accent")
                .trim(),
            ),
            "#ff741b",
          );
          console.log("Rendered", path + route || "home");
        } finally {
          await p.close();
        }
      }),
    );
  }
} finally {
  await b.close();
}
