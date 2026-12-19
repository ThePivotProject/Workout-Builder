// Standalone, fictional-data preview for the bundled portfolio.
import React from "react";
import { createRoot } from "react-dom/client";
import { Curated } from "./src/Curated";
createRoot(document.getElementById("root")).render(
  <Curated
    people={[{ id: "demo", name: "Demo athlete • fictional data only" }]}
    close={() => location.assign("../")}
  />,
);
