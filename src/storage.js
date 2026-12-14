import { checked, db, family, coach, household, respond } from "./auth";
export async function load() {
  if (db) return family ? household("load") : coach("load");
  return Object.fromEntries(
    ["plans", "assignments", "reports", "metrics", "notes"].map((table) => [
      table,
      JSON.parse(localStorage.getItem("wb-" + table) || "[]"),
    ]),
  );
}
export async function write(table, row) {
  if (!db) {
    if (table === "reports" && !row.created)
      row = { ...row, created: new Date().toISOString() };
    const rows = (await load())[table];
    localStorage.setItem(
      "wb-" + table,
      JSON.stringify([row, ...rows.filter((r) => r.id !== row.id)]),
    );
  } else if (table === "notes") {
    if (family) await respond(row.id, row.response);
    else checked(await db.rpc("grit_note", { payload: row }));
  } else if (family) await household("reports", row);
  else if (table === "metrics")
    checked(await db.rpc("grit_measure", { target: row.athlete, result: row }));
  else await coach(table, row.athlete, row.body);
  return load();
}
