import { db, checked } from "./auth";
export async function load() {
  const tables = ["plans", "assignments", "reports"];
  return Object.fromEntries(
    await Promise.all(
      tables.map(async (table) => [
        table,
        db
          ? checked(await db.from(table).select())
          : JSON.parse(localStorage.getItem("wb-" + table) || "[]"),
      ]),
    ),
  );
}
export async function write(table, row) {
  if (!db) {
    const rows = (await load())[table];
    localStorage.setItem(
      "wb-" + table,
      JSON.stringify([row, ...rows.filter((r) => r.id !== row.id)]),
    );
  } else if (
    table === "plans" &&
    checked(await db.from(table).select("id").eq("id", row.id)).length
  ) {
    checked(
      await db
        .from(table)
        .update({ body: row.body })
        .eq("id", row.id)
        .select()
        .single(),
    );
  } else checked(await db.from(table).insert(row));
  return load();
}
