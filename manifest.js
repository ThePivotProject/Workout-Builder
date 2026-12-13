import { editorial, media } from "./src/assets.js";
import { library } from "./src/library.js";
import { existsSync, writeFileSync } from "node:fs";
const drills = Object.fromEntries(library.map(({ id }) => [id, media(id)]));
for (const item of Object.values(drills))
  for (const file of [item.start, item.finish]) {
    if (
      file &&
      !existsSync((item.status === "approved" ? "public/" : "") + file)
    )
      throw Error("Missing file " + file);
  }
writeFileSync(
  "asset-manifest.json",
  JSON.stringify({ editorial, drills }, null, 2) + "\n",
);
