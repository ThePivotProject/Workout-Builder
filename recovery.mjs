// Keep a second entry point on the same origin so family device credentials
// still work if a cached document, JS bundle or stylesheet becomes unavailable.
import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync("dist/" + file, "utf8");
const html = read("index.html");
const js = read(html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1]);
const css = read(html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1]);
if (!js.length || !css.length || /<\/script/i.test(js) || /<\/style/i.test(css))
  throw Error("Cannot inline app safely");
writeFileSync(
  "dist/grit.html",
  html
    .replace(
      /<script type="module"[^>]+><\/script>/,
      () => '<script type="module">' + js + "</script>",
    )
    .replace(
      /<link rel="stylesheet"[^>]+>/,
      () =>
        "<style>" +
        css
          .replaceAll("url(./", "url(./assets/")
          .replaceAll("url(../", "url(./") +
        "</style>",
    ),
);
