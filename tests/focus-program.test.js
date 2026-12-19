import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import {
  makeProgram,
  goalCards,
  sportDrills,
  divisions,
  facilityDay,
} from "../src/focus-program.js";
import { byId } from "../src/library.js";
import { total } from "../src/rules.js";
test("goal and sport plans stay within time, age and calendar limits", () => {
  for (const primaryGoal of Object.keys(goalCards))
    for (const sport of Object.keys(sportDrills))
      for (const ageDivision of divisions)
        for (const minutes of [30, 45, 60]) {
          const p = makeProgram({
            primaryGoal,
            sport,
            ageDivision,
            minutes,
            weeks: 6,
            days: 5,
            startDate: "2026-12-30",
          });
          assert.equal(p.sessions.length, 30);
          assert.equal(new Set(p.sessions.map((s) => s.date)).size, 30);
          for (const s of p.sessions) {
            assert.ok(total(s.items) <= minutes * 60);
            assert.ok(s.items.length >= 4);
            for (const i of s.items) assert.ok(byId[i.id].age <= s.p.age);
          }
        }
});
test("family verification, siblings, daily extension and atomic publication", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    const [coach, parent, outsider, a, b] = Array.from({ length: 5 }, () =>
      crypto.randomUUID(),
    );
    await db.exec(
      `create role anon;create role authenticated;create schema extensions;create schema auth;create schema roster_private;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.uid',true),'')::uuid$$;
 create table roster_private.calendar_candidates(id uuid primary key,display_name text,review_reason text);
 insert into auth.users values('${coach}','coach@example.org',now()),('${parent}','parent@example.org',now()),('${outsider}','stranger@example.org',now());
 insert into roster_private.calendar_candidates values('${a}','A',''),('${b}','B','');` +
        [
          "private",
          "metrics",
          "preview",
          "live",
          "grit-run-leaderboard",
          "focus-programs",
          "focus-plan-overview",
          "curated",
        ]
          .map((n) => readFileSync("supabase/" + n + ".sql", "utf8"))
          .join("\n"),
    );
    await db.query(
      "insert into roster_private.owner(address,account) values('coach@example.org',$1)",
      [coach],
    );
    const role = (id) =>
      db.exec("set role authenticated;set request.uid='" + id + "'");
    const rpc = async (fn, ...args) =>
      (
        await db.query(
          "select public.grit_" +
            fn +
            "(" +
            args.map((_, i) => "$" + (i + 1)).join(",") +
            ") as result",
          args,
        )
      ).rows[0].result;
    const home = (op, p = {}) => rpc("household", op, JSON.stringify(p));
    const pub = (op, p, ids = null, team = null, who = a) =>
      rpc("focus_publish", op, JSON.stringify(p), ids, team, who, null);
    const calendar = (who = a) => rpc("focus_today", who, null);
    await role(coach);
    const curated = (op,p={})=>rpc("curated",op,a,null,JSON.stringify(p))
    const schedule = {note:"Hip drive",tags:["Power"],days:2,weeks:0,minutes:30,grid:{0:[1,2,3,4,5]}}
    await assert.rejects(curated("approve",schedule))
    const approved = await curated("approve",{...schedule,approved:true})
    assert.equal(approved.note,schedule.note)
    const [t] = await home("team", {
      name: "Courts",
      sport: "Basketball",
      members: [a, b],
    });
    const invite = (athlete) =>
      home("invite", {
        team: t.id,
        athlete,
        email: "parent@example.org",
        relationship: "guardian",
      });
    const code = await invite(a),
      second = await invite(b);
    await role(outsider);
    await assert.rejects(curated("load"))
    assert.ok((await home("claim", { code })).error);
    await assert.rejects(calendar());
    await role(parent);
    assert.equal((await home("claim", { code })).length, 1);
    await assert.rejects(calendar(b));
    await assert.rejects(curated("approve",{...schedule,approved:true}))
    assert.equal((await curated("load")).id,approved.id)
    const mark={id:approved.id,slot:"0:2",done:true}
    assert.deepEqual((await curated("check",mark)).checks,["0:2"])
    await role(coach)
    const edited=await curated("approve",{...approved,approved:true,note:"Revised"})
    assert.equal(edited.note,"Revised")
    assert.deepEqual(edited.checks,["0:2"])
    await role(parent)
    assert.deepEqual((await curated("check",{...mark,done:false})).checks,[])
    assert.equal((await home("claim", { code: second })).length, 2);
    const opts = {
      sport: "Basketball",
      primaryGoal: "Quicker",
      ageDivision: divisions[0],
      startDate: facilityDay(),
      location: "Outside / At-Home",
    };
    const daily = makeProgram({ ...opts, weeks: 1, days: 1 });
    const id = await pub("daily", daily);
    assert.equal(await pub("daily", daily), id);
    const set = (wi, si, fin = false) =>
      rpc("focus_progress", a, null, id, 0, wi, si, true, fin);
    await assert.rejects(set(null, null, true));
    for (const [i, item] of daily.sessions[0].items.entries())
      for (let n = 1; n <= item.sets; n++) await set(i, n);
    await set(null, null, true);
    await set(null, null, true);
    assert.ok((await calendar()).rows[0].complete);
    const ext = makeProgram({ ...opts, weeks: 3, days: 2 }, daily.sessions[0]);
    const extended = await pub("extend", ext);
    assert.equal((await rpc("focus_plan", a, null, extended)).sessions.length, 6);
    await assert.rejects(rpc("focus_plan", b, null, extended));
    assert.equal(await pub("extend", ext), extended);
    assert.equal(
      (await calendar()).rows.filter((r) => r.date === opts.startDate).length,
      1,
    );
    assert.ok((await calendar()).rows.find((r) => r.index === 0).complete);
    assert.equal((await calendar(b)).rows.length, 0);
    await assert.rejects(pub("coach", ext, [b]));
    await role(coach);
    const assigned = makeProgram({ ...opts, weeks: 2, days: 3 });
    await assert.rejects(pub("coach", assigned, [a], t.id));
    const issued = await pub("coach", assigned, [a, b], t.id);
    assert.ok(issued);
    assert.ok(await pub("coach", assigned, [b, a], t.id));
    await role(parent);
    assert.ok((await calendar()).rows.every((r) => r.source === "coach"));
    assert.ok((await calendar(b)).rows.length);
    await assert.rejects(pub("daily", daily));
    await db.exec("set role anon");
    await assert.rejects(home("children"));
    await assert.rejects(db.query("select * from roster_private.programs"));
  } finally {
    await db.close();
  }
});
