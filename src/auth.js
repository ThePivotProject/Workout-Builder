import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key } = import.meta.env;
export const db =
  url || key
    ? createClient(url, key, { auth: { persistSession: false } })
    : null;
export function checked({ data, error }) {
  if (error) throw error;
  return data;
}
export async function identity(email, password) {
  if (!db) return { kind: "coach", roster: ["Demo athlete"] };
  const { user } = checked(
    await db.auth.signInWithPassword({ email, password }),
  );
  const members = checked(await db.from("members").select());
  const me = members.find((x) => x.id === user.id);
  if (!me) throw Error("Membership required");
  return {
    ...me,
    roster: members.filter((x) => x.coach === user.id).map((x) => x.id),
  };
}
