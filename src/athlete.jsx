import { BlueprintHome } from "./blueprint";
import {FocusToday} from "./focus-ui";
import {MobileBoard} from "./gym-board";
import {divisions} from "./gym-engine";
import { AthleteAgenda } from "./athlete-agenda";
import { locationOf } from "./diamond";
import { when } from "./assessment";
import { Highlight } from "./corner";
import { today, sessionDate } from "./dates";
import { portrait } from "./portrait";
import { saveProfile, gritCards, gritCardPreview } from "./auth";
import { AthleteChallenge, useChallenge } from "./challenge";
import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  UserRound,
  Activity,
  BookOpen,
} from "lucide-react";
import { Deck } from "./deck";
import { Field, HomeScreen } from "./components";
import { roles, sports, levels, goals, byId } from "./library";
import { total } from "./rules";
import { build } from "./program";
import { initial } from "./workout";
import Learn from "./learn";
import "./athlete.css";
const portraits = [
  "softball-hitting",
  "baseball-fielding",
  "speed-sprint",
  "softball-catching",
  "baseball-pitching",
];
const path = (id) => "./learn/anatomy-" + id + ".webp";
const sample = {
  ...initial,
  name: "First step • Preseason",
  goal: "Acceleration",
  focus: "MOVE",
};
const demoKey = "grit-fictional-profile";
const defaults = {
  name: "Alex",
  sport: "Softball",
  role: "Hitter",
  experience: "Intermediate",
  goal: "Acceleration",
  strength: "Quick hands",
  focus: "Stay balanced after the first step",
  walkupSong: "",
  proudOf: "",
  beyondSport: "",
  portrait: portraits[0],
  marks: [],
};
function readProfile() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(demoKey)) };
  } catch {
    return defaults;
  }
}
function Profile({ data, go, profile, save, count, live, preview }) {
  const [p, update] = useState(profile);
  const [mark, record] = useState("");
  const field = (k, label, options) => (
    <Field
      label={label}
      value={p[k] ?? ""}
      options={k === "goal" ? ["", ...options] : options}
      emptyLabel={k === "goal" ? "Choose a goal" : undefined}
      maxLength={k === "name" ? 60 : 80}
      set={(v) =>
        update({
          ...p,
          [k]: v,
          ...(k === "sport" ? { role: roles[v].split(" ")[0] } : {}),
        })
      }
    />
  );
  return (
    <div className="ath">
      <div className="identity">
        <img src={p.photo || path(p.portrait)} alt="" />
        <div>
          <small>
            {p.sport} / {p.role}
          </small>
          <h2>{p.name}</h2>
          {count} sessions completed
        </div>
      </div>
      <Highlight data={data} go={go} />
      <Deck label="Profile">
        <div className="ath-about">
          <small>BE BOLD. BE YOU.</small>
          <h3>More than an athlete</h3>
          {p.walkupSong || p.proudOf || p.beyondSport ? (
            <dl>
              {p.walkupSong && (
                <>
                  <dt>My walk-up song</dt>
                  <dd>{p.walkupSong}</dd>
                </>
              )}
              {p.proudOf && (
                <>
                  <dt>Something I’m proud of</dt>
                  <dd>{p.proudOf}</dd>
                </>
              )}
              {p.beyondSport && (
                <>
                  <dt>Beyond my sport</dt>
                  <dd>{p.beyondSport}</dd>
                </>
              )}
            </dl>
          ) : (
            <p>Share a little about what makes you, you.</p>
          )}
          <p>These answers are visible to your coach and paired family.</p>
        </div>
        <section>
          <div className="grid">
            {field("name", "Display name")}
            {field("sport", "Sport", sports)}
            {field("ageDivision", "Age division", ["", ...divisions])}
            {field("role", "Position", roles[p.sport].split(" "))}
            {field("experience", "Experience", levels)}
          </div>
          <div className="portraits">
            {portraits.map((id) => (
              <button
                key={id}
                aria-pressed={!p.photo && p.portrait === id}
                aria-label={id}
                onClick={() => update({ ...p, photo: undefined, portrait: id })}
              >
                <img src={path(id)} alt="" />
              </button>
            ))}
          </div>
        </section>
        <section>
          {field("goal", "Performance goal", goals)}
          {field("strength", "My strength")}
          {field("focus", "What I’m working on")}
        </section>
        <section>
          <Field
            label="Personal benchmark or accomplishment"
            value={mark}
            set={record}
            maxLength={80}
            placeholder="10 m sprint · 2.1 s"
          />
          <button
            disabled={!mark.trim()}
            onClick={() => {
              update({
                ...p,
                marks: [
                  new Date().toLocaleDateString() + " · " + mark,
                  ...p.marks,
                ],
              });
              record("");
            }}
          >
            Add entry
          </button>
          <Deck label="History" size={2}>
            {p.marks.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
          </Deck>
        </section>
        <section>
          <h3>Be bold. Be you.</h3>
          <p>All optional. Share what feels right for you.</p>
          {field("walkupSong", "What’s your walk-up song?")}
          {field("proudOf", "What’s something you’re proud of?")}
          {field("beyondSport", "What do you enjoy beyond your sport?")}
        </section>
        {live && (
          <section>
            <h3>Profile photo</h3>
            <p>Use a guardian-approved photo. Your coach can see it.</p>
            <input
              aria-label="Profile photo"
              disabled={preview}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const f = e.target.files[0];
                if (!f) return;
                try {
                  const photo = await portrait(f);
                  update((prev) => ({ ...prev, photo }));
                } catch {
                  alert("Choose a JPEG, PNG or WebP under 15 MB.");
                }
              }}
            />
            {p.photo && (
              <button
                disabled={preview}
                onClick={() => update({ ...p, photo: undefined })}
              >
                Remove photo
              </button>
            )}
          </section>
        )}
      </Deck>
      <button
        className="hot"
        disabled={preview || !p.name.trim()}
        onClick={() => save(p)}
      >
        {preview ? "Preview only" : "Save profile"}
      </button>
    </div>
  );
}
function progress(a, reports) {
  const rows = reports.filter((r) => r.assignment === a.id).map((r) => r.body);
  const complete = new Set(
    rows
      .filter(
        (r) =>
          r.ready === "Ready" &&
          !r.short &&
          a.body.sessions[r.index]?.items.every(
            (_, i) => r.done?.[i] === "Completed",
          ),
      )
      .map((r) => r.index),
  );
  const due = a.body.sessions.findIndex(
    (s, i) => !complete.has(i) && sessionDate(a.body, s) === today(),
  );
  return {
    complete,
    hold: rows.some((r) => r.ready === "Pain or injury"),
    next:
      due >= 0 ? due : a.body.sessions.findIndex((_, i) => !complete.has(i)),
  };
}
function Outline({ a, reports, launch, family, preview }) {
  const { complete, hold, next } = progress(a, reports);
  const plan = a.body;
  const [week, change] = useState(plan.sessions[next]?.week || 0);
  const [selected, pick] = useState(Math.max(0, next));
  const s = plan.sessions[selected];
  return (
    <section className="outline">
      <small>
        {preview ? "Sample • unassigned" : plan.p.sport + " / " + plan.p.role}
      </small>
      <h3>{plan.name}</h3>
      <progress value={complete.size} max={plan.sessions.length} />{" "}
      {complete.size} / {plan.sessions.length} complete
      <div className="row">
        {plan.objectives.map((_, i) => (
          <button
            key={i}
            aria-pressed={week === i}
            onClick={() => {
              change(i);
              pick(plan.sessions.findIndex((z) => z.week === i));
            }}
          >
            W{i + 1}
          </button>
        ))}
      </div>
      <p>{plan.objectives[week]}</p>
      {plan.sessions.map(
        (session, i) =>
          session.week === week && (
            <button
              key={i}
              className="line"
              aria-pressed={selected === i}
              onClick={() => pick(i)}
            >
              {plan.startDate
                ? new Date(
                    sessionDate(plan, session) + "T12:00:00",
                  ).toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })
                : session.day}{" "}
              · {session.goal} · {locationOf(session)}
              <small>
                {complete.has(i)
                  ? "Done"
                  : Math.ceil(total(session.items) / 60) + " min"}
              </small>
            </button>
          ),
      )}
      <p>{[...new Set(s.items.map((x) => byId[x.id]?.category || "Turf"))].join(" · ")}</p>
      {hold ? (
        <p role="alert">Paused for coach review. Wait for a new assignment.</p>
      ) : family || preview ? (
        <p>
          {preview
            ? "Your coach’s assignments will appear here."
            : "Read-only schedule"}
        </p>
      ) : (
        <button className="hot" onClick={() => launch(a, selected)}>
          View training <ArrowRight />
        </button>
      )}
    </section>
  );
}
export function Athlete({
  page,
  go,
  data,
  launch,
  notify,
  live,
  preview,
  previewTarget,
  saved,
}) {
  const [homeTab, setHomeTab] = useState("Explore");
  const [cardsData, setCardsData] = useState(null);
  const [cardsError, setCardsError] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [cardBusy, setCardBusy] = useState(false);
  const [cardEvent, setCardEvent] = useState(null);
  useEffect(() => {
    if (page !== 8 || !live || (preview && !previewTarget)) return;
    let active = true;
    (preview ? gritCardPreview(previewTarget) : gritCards("load"))
      .then((result) => {
        if (active) {
          setCardsData(result);
          setCardsError(false);
        }
      })
      .catch(() => {
        if (active) setCardsError(true);
      });
    return () => {
      active = false;
    };
  }, [page, live, preview, previewTarget]);
  const team = useChallenge(previewTarget || null, page === 8);
  const [profile, set] = useState(() =>
    live
      ? {
          ...defaults,
          name: "Athlete",
          sport: "General athletic performance",
          role: "Athlete",
          goal: "",
          strength: "",
          focus: "",
          ...data.profile,
          portrait: portraits.includes(data.profile?.portrait)
            ? data.profile.portrait
            : defaults.portrait,
          sport: sports.includes(data.profile?.sport)
            ? data.profile.sport
            : "General athletic performance",
        }
      : readProfile(),
  );
  const [example] = useState(() => ({
    id: "sample",
    body: build(sample, true),
  }));
  const plans = data.assignments;
  const summaries = plans.map((a) => progress(a, data.reports));
  const due = summaries.findIndex(
    ({ hold, next }, i) =>
      !hold &&
      next >= 0 &&
      sessionDate(plans[i].body, plans[i].body.sessions[next]) === today(),
  );
  const current =
    due >= 0 ? due : summaries.findIndex((x) => !x.hold && x.next >= 0);
  const count = summaries.reduce((n, x) => n + x.complete.size, 0);
  const nextDated = plans
    .flatMap((plan, i) =>
      plan.body.sessions.flatMap((session, index) => {
        const date = sessionDate(plan.body, session);
        return date >= today() &&
          !summaries[i].complete.has(index) &&
          !summaries[i].hold
          ? [date]
          : [];
      }),
    )
    .sort()[0];
  const now = new Date();
  const start = new Date(now);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const upcoming = plans
    .flatMap((a, i) =>
      a.body.sessions.flatMap((session, index) => {
        const date = sessionDate(a.body, session);
        return date >= today(start) && date <= today(end)
          ? [
              {
                session,
                index,
                date,
                ...summaries[i],
                id: a.id,
                name: a.body.name,
                assignment: a,
              },
            ]
          : [];
      }),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = new Set();
  for (const a of plans) {
    for (const r of data.reports.filter((r) => r.assignment === a.id)) {
      const session = a.body.sessions[r.body.index];
      const time = Date.parse(r.created);
      if (
        session?.items.length &&
        time <= now.getTime() &&
        time >= now.getTime() - 14 * 86400000 &&
        r.body.ready === "Ready" &&
        !r.body.short &&
        session.items.every((_, i) => r.body.done?.[i] === "Completed")
      )
        recent.add(a.id + ":" + r.body.index);
    }
  }
  const muscles = [
    ...new Set(
      upcoming.flatMap(({ session }) =>
        session.items
          .flatMap((item) => [byId[item.id]?.primary, byId[item.id]?.secondary])
          .filter(Boolean),
      ),
    ),
  ].slice(0, 5);
  if (page === 9)
    return (
      <Profile
        data={data}
        go={go}
        profile={profile}
        count={count}
        live={live}
        preview={preview}
        save={async (p) => {
          if (preview) return;
          try {
            if (live) {
              await saveProfile(p);
              saved(p);
            } else localStorage.setItem(demoKey, JSON.stringify(p));
            set(p);
            notify("Profile saved");
          } catch {
            notify(
              "Profile could not be saved. Check your session and try again.",
            );
          }
        }}
      />
    );
  if (page === 11) return <Learn profile={profile} />;
  if (page === 10 || page === 12)
    return (
      <div className="ath">
        {plans.length ? (
          <Deck jump label="Plan">
            {plans.map((a) => (
              <Outline
                key={a.id}
                a={a}
                family={page === 12}
                reports={data.reports}
                launch={launch}
              />
            ))}
          </Deck>
        ) : live ? (
          <p>No assigned plans yet.</p>
        ) : (
          <Outline a={example} reports={[]} preview />
        )}
      </div>
    );
  const cards = [
    ["Build", "My profile", UserRound, profile.photo || path(profile.portrait)],
    ["Train", "My training", Activity, "./card1.webp"],
    ["Understand", "Performance anatomy", BookOpen, path("baseball-pitching")],
  ];
  return (
    <div className="ath-home">
      <BlueprintHome profile={profile} target={previewTarget || null} metrics={data.metrics} go={go} preview={preview}/>
      <div className="ath-quick-access" aria-label="Quick access">
        <button onClick={() => document.getElementById("athlete-today")?.scrollIntoView({behavior:"smooth"})}>Today</button>
        <button onClick={() => document.getElementById("athlete-week")?.scrollIntoView({behavior:"smooth"})}>This week</button>
        <button onClick={() => go(21)}>GRIT on Turf</button>
        <button onClick={() => go(13)}>Metrics / Progress</button>
      </div>
      <div id="athlete-today">{!preview && <FocusToday/>}</div>
      {preview && <div id="athlete-week"><AthleteAgenda
        rows={upcoming}
        day={today(now)}
        open={(row) => launch(row.assignment, row.index)}
      /></div>}
      <details className="ath-more" open={!live || preview || undefined}>
        <summary>More athlete tools</summary>
      <section className="ath-banner athlete-card">
        <div className="ath-card-top">
          <button
            className="ath-avatar"
            onClick={() => go(9)}
            aria-label="Open athlete profile"
          >
            {profile.photo ? (
              <img src={profile.photo} alt="" />
            ) : cardsData?.photos?.length ? (
              <img
                src={`https://drive.google.com/thumbnail?id=${encodeURIComponent(cardsData.photos[0])}&sz=w200`}
                alt=""
              />
            ) : (
              <UserRound />
            )}
          </button>
          <div>
            <small>
              {team.result?.team
                ? `TEAM ${team.result.challenge?.["team" + team.result.team] || (team.result.team === 1 ? "We Are Built" : "We Are Bold")}`
                : "MY TEAM"}
            </small>
            <h1>{profile.name}</h1>
            <button className="ath-text-link" onClick={() => go(9)}>
              View profile <ArrowRight />
            </button>
          </div>
        </div>
        <div className="ath-card-stats">
          <div>
            <small>GRIT SCORE</small>
            <p>
              {cardsError
                ? "Score unavailable"
                : cardsData
                  ? cardsData.balance
                  : live && !preview
                    ? "Loading score…"
                    : "50"}
            </p>
            {!preview && (
              <button className="ath-text-link" onClick={() => go(14)}>
                View scores <ArrowRight />
              </button>
            )}
          </div>
          <div>
            <small>NEXT SESSION</small>
            {(data.appointments || [])
              .filter((a) => Date.parse(a.ends) > Date.now())
              .slice(0, 1)
              .map((a) => (
                <p key={a.starts}>
                  {when(a.starts)} ET
                  <br />
                  {a.place}
                </p>
              ))}
            {!(data.appointments || []).some(
              (a) => Date.parse(a.ends) > Date.now(),
            ) && (
              <p>
                {nextDated ? (
                  <>
                    {new Date(nextDated + "T12:00:00").toLocaleDateString(
                      undefined,
                      { weekday: "short", month: "short", day: "numeric" },
                    )}
                    <br />
                    Time not set
                  </>
                ) : (
                  "No upcoming session"
                )}
              </p>
            )}
          </div>
        </div>
        <button
          className="hot"
          onClick={() =>
            current < 0 || preview
              ? go(10)
              : launch(plans[current], summaries[current].next)
          }
        >
          View training <ArrowRight />
        </button>
      </section>
      <div className="ath-tabs" aria-label="Athlete home sections">
        {["Explore", "My progress", "This week", "Team challenge", "Grit Run Leaderboard"].map(
          (tab) => (
            <button
              key={tab}
              aria-pressed={homeTab === tab}
              onClick={() => setHomeTab(tab)}
            >
              {tab}
            </button>
          ),
        )}
      </div>
      {homeTab === "Explore" && (
        <div>
          <div className="section">
            <h2>Athlete hub</h2>
            <i />
            <HomeScreen />
          </div>
          <div className="tiles">
            {cards.map(([title, sub, Icon, url], i) => (
              <button
                key={title}
                style={{
                  backgroundImage:
                    "linear-gradient(90deg,#101014 29%, transparent),url(" +
                    url +
                    ")",
                }}
                onClick={() => go(9 + i)}
              >
                <Icon />
                <div>
                  <strong>{title}</strong>
                  {sub}
                </div>
                <ArrowUpRight />
              </button>
            ))}
            <button
              className="lift-card"
              onClick={() => setHomeTab("Lift Them Up")}
            >
              <strong>Lift Them Up</strong>
              <span>Send a GRIT card</span>
              <ArrowRight />
            </button>
          </div>
          <div className="row saved">
            <button onClick={() => go(12)}>
              Family view <ArrowRight />
            </button>
            <button onClick={() => go(7)}>
              Check-ins <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {homeTab === "My progress" && (
        <section className="ath-panel">
          <small>TRAINING ACTIVITY · LAST 14 DAYS</small>
          <h2>
            {recent.size
              ? `${recent.size} session${recent.size === 1 ? "" : "s"} completed`
              : "Every session is a step forward"}
          </h2>
          <p>
            {recent.size
              ? "Keep building on the work you’ve put in."
              : count
                ? `${count} session${count === 1 ? "" : "s"} completed overall. Your recent sessions will show here.`
                : "Your completed sessions will show up here."}
          </p>
          <p>
            Progress includes what you and your coach notice together, on and
            off the field.
          </p>
          {(data.notes || []).find((note) => note.kind === "Progress") ? (
            <>
              <h3>From your coach</h3>
              <p>
                {
                  (data.notes || []).find((note) => note.kind === "Progress")
                    .message
                }
              </p>
              <button onClick={() => go(15)}>
                Coach’s Corner <ArrowRight />
              </button>
            </>
          ) : (
            <p>
              After you and your coach talk about your progress, your coach can
              share a note here.
            </p>
          )}
          <button onClick={() => go(16)}>
            My check-in & progress <ArrowRight />
          </button>
        </section>
      )}
      {homeTab === "This week" && (
        <section className="ath-panel ath-week-panel">
          <small>THIS WEEK</small>
          <h2>Your week ahead</h2>
          {upcoming.length ? (
            <Deck label="Upcoming session" jump>
              {upcoming.map(({ id, index, session, date, complete, hold }) => (
                <ul className="ath-week" key={id + index}>
                  <li>
                    <span>
                      {new Date(date + "T12:00:00").toLocaleDateString(
                        undefined,
                        { weekday: "short", month: "short", day: "numeric" },
                      )}
                    </span>
                    <strong>
                      {session.goal} · {locationOf(session)}
                    </strong>
                    <span>
                      {hold
                        ? "Paused for coach review"
                        : complete.has(index)
                          ? "Complete"
                          : "Planned"}
                    </span>
                  </li>
                </ul>
              ))}
            </Deck>
          ) : (
            <p>No dated training this week. Check Train for your full plan.</p>
          )}
          {muscles.length > 0 && (
            <p>
              <strong>Muscles in your plan:</strong> {muscles.join(" · ")}
            </p>
          )}
          <button onClick={() => go(10)}>
            View training <ArrowRight />
          </button>
        </section>
      )}
      {homeTab === "Grit Run Leaderboard" && <MobileBoard initialDivision={profile.ageDivision} target={previewTarget || null}/>}
      {homeTab === "Team challenge" && <AthleteChallenge {...team} />}
      {homeTab === "Lift Them Up" && (
        <section className="ath-panel">
          <h2>Send a GRIT card</h2>
          <p>
            Encourage another member. Earn one point for each card, up to three
            points per day.
          </p>
          {!live || preview ? (
            <p>Sign in as an athlete to send a card.</p>
          ) : (
            <>
              <label>
                To{" "}
                <select
                  value={recipient}
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    setCardEvent(null);
                  }}
                >
                  <option value="">Choose a member</option>
                  {cardsData?.members?.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Your encouragement
                <textarea
                  maxLength={300}
                  value={cardMessage}
                  onChange={(e) => {
                    setCardMessage(e.target.value);
                    setCardEvent(null);
                  }}
                />
              </label>
              <button
                className="hot"
                disabled={cardBusy || !recipient || !cardMessage.trim()}
                onClick={async () => {
                  const id = cardEvent || crypto.randomUUID();
                  setCardEvent(id);
                  setCardBusy(true);
                  try {
                    const result = await gritCards(
                      "send",
                      recipient,
                      id,
                      cardMessage,
                    );
                    setCardsData(await gritCards("load"));
                    setRecipient("");
                    setCardMessage("");
                    setCardEvent(null);
                    notify(
                      result.earned
                        ? "GRIT card sent · +1 point"
                        : "GRIT card sent",
                    );
                  } catch {
                    notify("Could not confirm your card. Please try again.");
                  } finally {
                    setCardBusy(false);
                  }
                }}
              >
                Send GRIT card
              </button>
              <h3>Cards for you</h3>
              {cardsData?.inbox?.length ? (
                cardsData.inbox.map((c) => (
                  <article key={c.id}>
                    <strong>{c.from}</strong>
                    <p>{c.message}</p>
                  </article>
                ))
              ) : (
                <p>Your encouragement will appear here.</p>
              )}
            </>
          )}
          <button onClick={() => setHomeTab("Explore")}>Back to home</button>
        </section>
      )}
      </details>
    </div>
  );
}
