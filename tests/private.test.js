import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";
test("private access, redemption, scoped plans, PIN lock, feedback and revocation", async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  const [coach, other, a, b, plan] = Array.from({ length: 5 }, () =>
    crypto.randomUUID(),
  );
  await db.exec(
    `create role anon;create role authenticated;create schema extensions;create schema auth;create schema roster_private;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.uid')::uuid$$;
create table roster_private.calendar_candidates(id uuid primary key,display_name text,review_reason text);
insert into auth.users values('${coach}','coach@example.org',now()),('${other}','other@example.org',now());
insert into roster_private.calendar_candidates values('${a}','A','check'),('${b}','B','check');` +
      readFileSync("supabase/private.sql", "utf8") +
      readFileSync("supabase/metrics.sql", "utf8") +
      readFileSync("supabase/preview.sql", "utf8") +
      readFileSync("supabase/live.sql", "utf8") +
      readFileSync("supabase/corner.sql", "utf8") +
      readFileSync("supabase/assessment.sql", "utf8") +
      readFileSync("supabase/challenge.sql", "utf8") +
      readFileSync("supabase/team-assignment.sql", "utf8") +
      readFileSync("supabase/bonus.sql", "utf8") +
      readFileSync("supabase/grit-cards.sql", "utf8") +
      readFileSync("supabase/camera-metrics.sql", "utf8") +
      readFileSync("supabase/circuit.sql", "utf8") +
      readFileSync("supabase/age-leaderboard.sql", "utf8") +
      readFileSync("supabase/grit-run-leaderboard.sql", "utf8") +
      `
insert into roster_private.owner(address) values('coach@example.org');set role authenticated;set request.uid='${other}'`,
  );
  const rpc = async (fn, ...args) =>
    (
      await db.query(
        "select grit_" +
          fn +
          "(" +
          args.map((_, i) => "$" + (i + 1)).join(",") +
          ") as result",
        args,
      )
    ).rows[0].result;
  const family = (...args) => rpc("family", ...args);
  const admin = (...args) => rpc("coach", ...args);
  await assert.rejects(admin("load"));
  await assert.rejects(rpc("preview", a));
  await assert.rejects(rpc("challenge", null, null, null));
  await db.exec("set request.uid='" + coach + "'");
  assert.equal((await admin("load")).people.length, 2);
  const attempt = crypto.randomUUID();
  const finished = new Date().toISOString();
  const result = [attempt, a, null, "Softball", "12 & Under", 6198, finished];
  const savedBoard = await rpc("run_save", ...result);
  assert.equal(savedBoard[0].cs, 6198);
  assert.deepEqual(await rpc("run_save", ...result), savedBoard);
  await assert.rejects(rpc("run_save", ...result.slice(0,5), 6000, finished));
  await rpc("run_save", crypto.randomUUID(), b, null, "Baseball", "12 & Under", 6198, finished);
  await rpc("run_save", crypto.randomUUID(), null, "Guest", "Adult Fitness", "13 & Over", 4500, finished);
  await rpc("run_save", crypto.randomUUID(), a, null, "Softball", "13 & Over", 5700, finished);
  await rpc("run_save", crypto.randomUUID(), a, null, "Softball", "13 & Over", 6700, finished);
  const frame = JSON.stringify({gym:true, move:"bird-dog",board:savedBoard});
  await rpc("gym_screen","ababababab",frame);
  await rpc("gym_screen","ababababab",frame);
  await rpc("gym_screen","ababababab",null);
  await assert.rejects(rpc("gym_screen","ababababab",JSON.stringify({board:savedBoard,privateProfile:{}})));
  const teams = await rpc("challenge", null, null, null);
  assert.deepEqual(teams.members.map((m) => m.team).sort(), [1, 2]);
  await rpc(
    "challenge",
    null,
    null,
    JSON.stringify({
      op: "save",
      week: teams.week,
      title: "Teamwork",
      instructions: "One point per activity",
      team1: "We Are Built",
      team2: "We Are Bold",
      score1: 3,
      score2: 2,
    }),
  );
  assert.equal((await rpc("challenge", null, a, null)).challenge.score1, 3);
  await assert.rejects(
    rpc(
      "challenge",
      null,
      null,
      JSON.stringify({
        op: "save",
        week: teams.week,
        title: "Teamwork",
        instructions: "Points",
        team1: "Built",
        team2: "Bold",
        score1: -1,
      }),
    ),
  );
  await admin("plans", null, JSON.stringify({ id: plan }));
  for (const who of [a, b])
    await admin("assignments", who, JSON.stringify({ sessions: [{}] }));
  const measure = (who) =>
    rpc(
      "measure",
      who,
      JSON.stringify({
        test: "vertical",
        value: 12,
        measured: "2026-11-05",
        method: "jump mat",
      }),
    );
  await measure(a);
  await measure(b);
  await assert.rejects(rpc("preview", null));
  const preview = await rpc("preview", a);
  assert.equal(preview.assignments.length, 1);
  assert.equal(preview.metrics.length, 1);
  assert.deepEqual(preview.plans, []);
  assert.equal(preview.profile.name, "A");
  const entry = crypto.randomUUID();
  await rpc("live", "open", JSON.stringify({ id: entry, athlete: a }));
  const bonusId = crypto.randomUUID();
  await rpc("bonus", a, entry, bonusId, 5, "Great teamwork", false);
  await rpc("bonus", a, entry, bonusId, 5, "Great teamwork", false);
  await assert.rejects(
    rpc("bonus", b, entry, crypto.randomUUID(), 5, "Wrong athlete", false),
  );
  await assert.rejects(
    rpc("bonus", a, entry, crypto.randomUUID(), 0, "Invalid", false),
  );
  await db.exec("set request.uid='" + other + "'");
  await assert.rejects(
    rpc("bonus", a, entry, crypto.randomUUID(), 5, "No access", false),
  );
  await db.exec("set request.uid='" + coach + "'");
  const scores = (token, ratings) => rpc("scores", token, a, entry, ratings);
  assert.equal((await scores(null, null))[0].bonus, 5);
  assert.equal((await scores(null, "[5,4,3,2]"))[0].coach, null);
  await assert.rejects(scores(null, "[1,1,1,1]"));
  await rpc(
    "live",
    "broadcast",
    JSON.stringify({ code: "ba7816bf8f", frame: { move: "Jump" } }),
  );
  const note = (athlete, kind, id = crypto.randomUUID()) =>
    rpc(
      "note",
      JSON.stringify({
        id,
        athlete,
        kind,
        message: "test " + kind,
        due: kind === "Homework" ? "2027-01-01" : null,
      }),
    );
  const hw = crypto.randomUUID(),
    foreign = crypto.randomUUID(),
    hidden = crypto.randomUUID();
  await note(a, "Private", hidden);
  await note(a, "Progress");
  await note(a, "Homework", hw);
  await note(b, "Homework", foreign);
  assert.equal((await admin("load")).notes.length, 4);
  assert.equal((await rpc("preview", a)).notes.length, 2);
  const invite = await admin("invite", a);
  const inviteB = await admin("invite", b);
  await db.exec("set role anon;set request.uid='" + other + "'");
  await assert.rejects(admin("load"));
  await assert.rejects(rpc("preview", a));
  await assert.rejects(measure(a));
  const { session, device } = await family("claim", invite, "493716");
  const myBoard = await rpc("run_standings",session,null);
  assert.equal(myBoard.length,3);
  assert.equal(myBoard.filter(row=>row.own).length,2);
  assert.ok(myBoard.every(row=>row.rank===1));
  assert.equal(myBoard.find(row=>row.division==="13 & Over").cs,5700);
  await assert.rejects(rpc("run_save", ...result));
  await assert.rejects(rpc("run_standings","expired",null));
  await assert.rejects(rpc("run_standings",session,b));
  await assert.rejects(db.query("select * from roster_private.grit_run_leaderboard"));
  await rpc("profile",session,JSON.stringify({name:"A",ageDivision:"12 & Under"}));
  await assert.rejects(rpc("profile",session,JSON.stringify({name:"A",ageDivision:"unknown"})));
  const sessionB = (await family("claim", inviteB, "493716")).session;
  assert.equal(
    (await rpc("cards", session, "load", null, null, null)).balance,
    50,
  );
  const card = crypto.randomUUID();
  await rpc("cards", session, "send", b, card, "Great work!");
  await rpc("cards", session, "send", b, card, "Great work!");
  assert.equal(
    (await rpc("cards", session, "load", null, null, null)).balance,
    51,
  );
  assert.equal(
    (await rpc("cards", sessionB, "load", null, null, null)).inbox[0].message,
    "Great work!",
  );
  assert.equal(
    (await rpc("cards", session, "load", null, null, null)).inbox.length,
    0,
  );
  await assert.rejects(
    rpc("cards", session, "send", a, crypto.randomUUID(), "Self"),
  );
  for (let i = 0; i < 4; i++)
    await rpc("cards", session, "send", b, crypto.randomUUID(), "Keep it up!");
  assert.equal(
    (await rpc("cards", session, "load", null, null, null)).balance,
    53,
  );
  assert.equal(
    (await rpc("cards", sessionB, "load", null, null, null)).inbox.length,
    5,
  );

  await assert.rejects(
    rpc("adjust", a, entry, crypto.randomUUID(), -1, "No coach"),
  );

  await assert.rejects(
    rpc("bonus", a, entry, crypto.randomUUID(), 5, "Not coach", false),
  );
  assert.equal((await scores(session, null))[0].bonus, 5);
  assert.equal(
    (await scores(session, null))[0].bonusLast.reason,
    "Great teamwork",
  );
  await assert.rejects(note(a, "Progress"));
  for (const id of [foreign, hidden])
    await assert.rejects(rpc("homework", session, id, "Completed"));
  await assert.rejects(rpc("homework", "expired", hw, "Completed"));
  await rpc("homework", session, hw, "Completed");
  const notes = (await family("load", session)).notes;
  assert.equal(notes.length, 2);
  assert.ok(notes.every((n) => n.athlete === a && n.kind !== "Private"));
  assert.equal(notes.find((n) => n.id === hw).response, "Completed");
  await assert.rejects(rpc("live", "open", "{}"));
  assert.deepEqual(await rpc("screen", "abc"), { move: "Jump" });
  assert.deepEqual(await rpc("screen", "bad"), {});
  await assert.rejects(scores(null, null));
  assert.equal((await scores(session, null))[0].coach, null);
  await assert.rejects(scores(session, "[1,2,3,6]"));
  assert.deepEqual((await scores(session, "[4,3,2,1]"))[0].coach, [5, 4, 3, 2]);
  await assert.rejects(scores(session, "[1,1,1,1]"));
  assert.equal(await family("claim", invite, "493716"), null);
  await assert.rejects(rpc("profile", "invalid", '{"name":"Alex"}'));
  await rpc("profile", session, '{"name":"Alex","walkupSong":"My song"}');
  assert.equal((await family("load", session)).profile.name, "Alex");
  assert.equal((await family("load", session)).profile.walkupSong, "My song");
  await assert.rejects(
    rpc(
      "profile",
      session,
      JSON.stringify({ name: "Alex", walkupSong: "x".repeat(81) }),
    ),
  );
  const data = await family("load", session);
  const athleteChallenge = await rpc("challenge", session, null, null);
  assert.ok([1, 2].includes(athleteChallenge.team));
  assert.equal(athleteChallenge.members, null);
  await assert.rejects(rpc("challenge", session, b, null));
  await assert.rejects(
    rpc("challenge", session, null, JSON.stringify({ op: "assign" })),
  );
  assert.equal(data.assignments.length, 1);
  assert.equal(data.plans.length, 0);
  assert.deepEqual(
    data.metrics.map((m) => m.athlete),
    [a],
  );
  assert.equal(data.assignments[0].athlete, a);
  const report = (assignment) =>
    family(
      "reports",
      session,
      null,
      JSON.stringify({
        assignment,
        body: { index: 0, ready: "Pain or injury", done: {} },
      }),
    );
  assert.equal(await report(plan), null);
  assert.equal(await report(data.assignments[0].id), true);
  assert.equal(await report(data.assignments[0].id), null);
  for (let i = 0; i < 5; i++)
    assert.equal(await family("login", device, "012345"), null);
  assert.equal(await family("login", device, "493716"), null);
  await db.exec("set role authenticated;set request.uid='" + coach + "'");
  const adjustId = crypto.randomUUID();
  await rpc("adjust", a, entry, adjustId, -2, "Session effort");
  await rpc("adjust", a, entry, adjustId, -2, "Session effort");
  await assert.rejects(
    rpc("adjust", b, entry, crypto.randomUUID(), -2, "Wrong athlete"),
  );
  assert.equal(
    (await rpc("cards", session, "load", null, null, null)).balance,
    51,
  );

  await rpc("bonus", a, entry, bonusId, null, null, true);
  assert.equal((await scores(null, null))[0].bonus, 0);
  assert.equal((await rpc("preview", a)).profile.name, "Alex");
  assert.equal((await rpc("preview", a)).profile.walkupSong, "My song");
  assert.equal((await rpc("preview", b)).profile.name, "B");
  await admin("revoke", a);
  await db.exec("set role anon;set request.uid='" + other + "'");
  assert.equal(await family("load", session), null);
  await assert.rejects(rpc("profile", session, '{"name":"Changed"}'));
  await db.exec("set role authenticated;set request.uid='" + coach + "'");
  const replacement = await admin("invite", a);
  await db.exec("set role anon;set request.uid='" + other + "'");
  const paired = await family("claim", replacement, "493716");
  assert.equal((await family("load", paired.session)).profile.name, "Alex");
  const checkin = crypto.randomUUID();
  await db.exec("reset role");
  await db.query(
    "insert into roster_private.appointments values ('a',$1,'A',now(),now(),'Gym'),('b',$2,'B',now(),now(),'Gym')",
    [a, b],
  );
  await db.exec("set role anon");
  await rpc("checkin", paired.session, checkin, "Need to talk", true);
  const updated = await family("load", paired.session);
  assert.equal(updated.appointments.length, 1);
  assert.equal(updated.appointments[0].label, "GRIT training");
  assert.ok(updated.reports.some((r) => r.body.feedback === "Need to talk"));
  await assert.rejects(rpc("reply", checkin, "private"));
  await db.exec("set role authenticated;set request.uid='" + coach + "'");
  await rpc("reply", checkin, "Let's talk");
  assert.equal(
    (await rpc("preview", a)).notes.find((n) => n.id === checkin).reply,
    "Let's talk",
  );
  const jointEntry = crypto.randomUUID();
  await rpc("live", "open", JSON.stringify({ id: jointEntry, athlete: a }));
  await assert.rejects(
    rpc("joint_scores", b, jointEntry, "[4,4,4,4]", "[5,5,5,5]"),
  );
  await assert.rejects(
    rpc("joint_scores", a, jointEntry, "[4,4,4,4]", "[5,5,5,6]"),
  );
  await db.exec("set request.uid='" + other + "'");
  await assert.rejects(
    rpc("joint_scores", a, jointEntry, "[4,4,4,4]", "[5,5,5,5]"),
  );
  await db.exec("set request.uid='" + coach + "'");
  assert.equal(
    await rpc("joint_scores", a, jointEntry, "[4,4,4,4]", "[5,5,5,5]"),
    true,
  );
  await assert.rejects(
    rpc("joint_scores", a, jointEntry, "[1,1,1,1]", "[1,1,1,1]"),
  );
  await db.exec("set role anon;set request.uid='" + other + "'");
  const jointRow = (await scores(paired.session, null)).find(
    (r) => r.id === jointEntry,
  );
  assert.deepEqual(jointRow.coach, [4, 4, 4, 4]);
  assert.deepEqual(jointRow.athlete, [5, 5, 5, 5]);
  await assert.rejects(
    rpc("joint_scores", a, jointEntry, "[1,1,1,1]", "[1,1,1,1]"),
  );
  await db.exec("set role authenticated;set request.uid='" + coach + "'");
  const partialEntry = crypto.randomUUID();
  await rpc("live", "open", JSON.stringify({ id: partialEntry, athlete: a }));
  await rpc("scores", null, a, partialEntry, "[3,3,3,3]");
  await assert.rejects(
    rpc("joint_scores", a, partialEntry, "[1,1,1,1]", "[5,5,5,5]"),
  );
  await db.exec("set role anon;set request.uid='" + other + "'");
  const completedPartial = await rpc(
    "scores",
    paired.session,
    a,
    partialEntry,
    "[4,4,4,4]",
  );
  assert.deepEqual(
    completedPartial.find((r) => r.id === partialEntry).coach,
    [3, 3, 3, 3],
  );
  await db.exec("set role authenticated;set request.uid='" + coach + "'");
  for (const [id, value, age] of [
    [a, 30, 12],
    [b, 40, 12],
    [b, 50, 13],
    [a, 25, 12],
  ]) {
    await rpc(
      "measure",
      id,
      JSON.stringify({
        test: "broad",
        value,
        measured: "2026-01-01",
        method: "Camera v1 · broad · age " + age,
      }),
    );
  }
  const board = (await rpc("preview", a)).ageBoard;
  assert.deepEqual(board.map((r) => [r.value, r.own]).sort(), [
    [30, true],
    [40, false],
  ]);
  const circuit = (id, value) =>
    rpc(
      "measure",
      id,
      JSON.stringify({
        test: "circuit",
        value,
        measured: "2026-01-01",
        method: "Circuit v1 · 1/2/3/4/5",
      }),
    );
  await circuit(a, 15);
  await circuit(b, 15);
  await assert.rejects(circuit(a, 25));
  await db.exec("set role anon");
  await assert.rejects(circuit(a, 15));
  const results = (await family("load", paired.session)).metrics.filter(
    (r) => r.test === "circuit",
  );
  assert.deepEqual(
    results.map((r) => [r.athlete, Number(r.value)]),
    [[a, 15]],
  );
  await db.exec(
    "reset role; update roster_private.challenge_teams set team=1; set role authenticated",
  );
  const batch = crypto.randomUUID();
  const mixed = {
    startDate: "2026-06-01",
    sessions: [
      {
        items: [
          { id: "barbell-romanian-deadlift", load: "RPE 5", tempo: "3-1-1" },
          { id: "home-to-first-run-through", distance: "60 ft" },
        ],
      },
    ],
  };
  const assign = (recipients) =>
    rpc("assign_team", 1, recipients, batch, JSON.stringify(mixed));
  await db.exec("set request.uid='" + other + "'");
  await assert.rejects(assign([a, b]));
  await db.exec("set request.uid='" + coach + "'");
  await assert.rejects(assign([a]));
  assert.equal(await assign([a, b]), 2);
  assert.equal(await assign([a, b]), 2);
  for (const athlete of [a, b]) {
    const rows = (await rpc("preview", athlete)).assignments.filter(
      (r) => r.body.teamAssignmentBatch === batch,
    );
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0].body.sessions, mixed.sessions);
    assert.equal(rows[0].body.startDate, mixed.startDate);
    assert.equal(rows[0].athlete, athlete);
  }
  await db.exec("set role anon");
  await assert.rejects(assign([a, b]));
  await db.close();
});
