import { build } from "vite";
import { cpSync, writeFileSync } from "node:fs";
const outDir = "../The-GRIT-Athlete-Training-Program/curated";
await build({
  publicDir: false,
  mode: "demo",
  envFile: false,
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "import.meta.env.VITE_SUPABASE_URL": "undefined",
    "import.meta.env.VITE_SUPABASE_KEY": "undefined",
  },
  build: {
    outDir,
    emptyOutDir: false,
    lib: {
      entry: "portfolio.jsx",
      formats: ["es"],
      fileName: () => "builder.js",
      cssFileName: "builder",
    },
    minify: "oxc",
  },
});
cpSync("public/curated", outDir + "/curated", { recursive: true });
writeFileSync(
  outDir + "/index.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>THE GRIT • Curated Builder Demo</title><link rel="stylesheet" href="./builder.css"><div id="root"></div><script>history.replaceState(null,"","?demo")</script><script type="module" src="./builder.js"></script></html>`,
);
