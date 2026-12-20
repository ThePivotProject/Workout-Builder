import { createClient } from "@supabase/supabase-js";
import {attributes, priorities, localWeek} from "./progress-model";
import {assessmentRatings,scoreMetric,pitchingRating,standards} from "./grit-attributes";
import {assessmentPRs} from "./assessment-pr";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: key } = import.meta.env;
const params = new URLSearchParams(location.search);
const demo = params.has("demo") || params.has("demoTV");
export const accountMode = params.has("account") ||
  (!!url && !!key && !demo && !params.has("family") &&
    !params.has("athlete") && !params.has("tv"));
export let family =
  params.has("family") || (!!url && !!key && !demo && params.has("athlete"));
export let privateMode = family || params.has("coach");
export let db =
  (privateMode || accountMode || params.has("tv")) && url && key
    ? createClient(url, key, {
        auth: family || params.has("tv") ? { persistSession: false, detectSessionInUrl: false } : { storageKey: "grit-household-auth", persistSession: true, detectSessionInUrl: true, flowType: "pkce" },
      })
    : null;
export function checked({ data, error }) {
  if (error) throw error;
  return data;
}
export async function identity(email, password) {
  if (!db) return { kind: "coach" };
  checked(await db.auth.signInWithPassword({ email, password }));
  return { kind: "coach" };
}
export async function coach(op, target = null, payload = null) {
  return checked(await db.rpc("grit_coach", { op, target, payload }));
}
const familySessionKey = "grit-family-session-v1";
let session = family ? localStorage.getItem(familySessionKey) : null;
const deviceKey = "grit-family-device-v1";
export const invite = family
  ? new URLSearchParams(location.hash.slice(1)).get("invite")
  : null;
if (invite) history.replaceState(null, "", location.pathname + "?family");
export async function unlock(pin, invitation = invite, client = db) {
  const credential = invitation || localStorage.getItem(deviceKey);
  if (!credential)
    throw Error("Open the private link from your coach on this device first.");
  const result = checked(
    await client.rpc("grit_family", {
      op: invitation ? "claim" : "login",
      credential,
      code: pin,
    }),
  );
  if (!result)
    throw Error(
      invitation
        ? "Link expired or already used. Ask your coach for a new link."
        : "Check your PIN. After five misses, wait 15 minutes.",
    );
  if (result.device) localStorage.setItem(deviceKey, result.device);
  session = result.session;
  localStorage.setItem(familySessionKey, session);
  return { kind: "athlete" };
}
export async function startPairedSession(pin, invitation) {
  const client = createClient(url, key, {
    auth: { persistSession: false, detectSessionInUrl: false },
  });
  const result = await unlock(pin, invitation, client);
  db = client;
  family = true;
  privateMode = true;
  history.replaceState(null, "", location.pathname + "?family");
  return result;
}
export async function restorePairedSession() {
  const stored = localStorage.getItem(familySessionKey);
  if (!stored || !url || !key) return false;
  const client = createClient(url, key, {
    auth: { persistSession: false, detectSessionInUrl: false },
  });
  const result = checked(await client.rpc("grit_family", { op: "load", credential: stored }));
  if (!result) {
    localStorage.removeItem(familySessionKey);
    return false;
  }
  session = stored;
  db = client;
  family = true;
  privateMode = true;
  history.replaceState(null, "", location.pathname + "?family");
  return true;
}
export function clearFamilySession() {
  session = null;
  localStorage.removeItem(familySessionKey);
}
export function hasFamilySession() { return !!session; }
export async function household(op, payload = null) {
  const result = checked(
    await db.rpc("grit_family", { op, credential: session, payload }),
  );
  if (!result)
    throw Error(
      "Access expired or request declined. Sign in again or contact your coach.",
    );
  return result;
}
export async function signOut() {
  try {
    if (family) await household("logout");
    else await db.auth.signOut();
  } finally {
    if (family) clearFamilySession();
    location.reload();
  }
}
export async function saveProfile(payload) {
  if (!family || !session) throw Error("Sign in as family first");
  return checked(
    await db.rpc("grit_profile", { credential: session, payload }),
  );
}
export async function challenge(target = null, payload = null) {
  if (!db) {
    if (payload?.op === "save")
      localStorage.setItem("grit-demo-challenge", JSON.stringify(payload));
    return {
      week: null,
      team: null,
      challenge: JSON.parse(
        localStorage.getItem("grit-demo-challenge") || "null",
      ),
      members: [],
    };
  }
  return checked(
    await db.rpc("grit_challenge", {
      credential: family ? session : null,
      target: family ? null : target,
      payload,
    }),
  );
}
export async function scores(target, entry = null, ratings = null) {
  if (db)
    return checked(
      await db.rpc("grit_scores", {
        credential: family ? session : null,
        target: family ? null : target,
        entry,
        ratings,
      }),
    );
  const rows = JSON.parse(localStorage.getItem("demo-reflections") || "[]");
  const side = target ? "coach" : "athlete";
  if (ratings) {
    const row = rows.find((r) => r.id === entry);
    if (!row || row[side]) throw Error("Already submitted");
    row[side] = ratings;
    localStorage.setItem("demo-reflections", JSON.stringify(rows));
  }
  return rows.map((r) => ({
    id: r.id,
    created: r.created,
    submitted: !!r[side],
    bonus: (r.bonuses || []).reduce((sum, event) => sum + event.points, 0),
    bonusLast: (r.bonuses || []).at(-1) || null,
    ...(r.coach && r.athlete ? r : {}),
  }));
}
export async function bonus(
  target,
  entry,
  event,
  points,
  reason,
  undo = false,
) {
  if (db)
    return checked(
      await db.rpc("grit_bonus", {
        target,
        entry,
        event,
        points,
        reason,
        undo,
      }),
    );
  const rows = JSON.parse(localStorage.getItem("demo-reflections") || "[]");
  const row = rows.find((r) => r.id === entry);
  if (!row) throw Error("Session unavailable");
  const events = row.bonuses || [];
  if (undo) {
    if (events.at(-1)?.id !== event) throw Error("Bonus unavailable");
    events.pop();
  } else if (!events.some((item) => item.id === event)) {
    events.push({ id: event, points, reason });
  }
  row.bonuses = events;
  localStorage.setItem("demo-reflections", JSON.stringify(rows));
  return true;
}
export async function jointScores(target, entry, coachRatings, athleteRatings) {
  if (db)
    return checked(
      await db.rpc("grit_joint_scores", {
        target,
        entry,
        coach_ratings: coachRatings,
        athlete_ratings: athleteRatings,
      }),
    );
  const rows = JSON.parse(localStorage.getItem("demo-reflections") || "[]");
  const row = rows.find((r) => r.id === entry);
  if (!row || row.coach || row.athlete)
    throw Error("A rating is already saved or the session is unavailable");
  row.coach = coachRatings;
  row.athlete = athleteRatings;
  localStorage.setItem("demo-reflections", JSON.stringify(rows));
  return true;
}
export async function respond(entry, answer) {
  if (!family || !session) throw Error("Sign in as family first.");
  return checked(
    await db.rpc("grit_homework", { credential: session, entry, answer }),
  );
}
export async function sendCheckin(entry, message, pain) {
  return checked(
    await db.rpc("grit_checkin", { credential: session, entry, message, pain }),
  );
}

export async function gritCards(
  op,
  target = null,
  cardId = null,
  message = null,
) {
  if (!family || !session) throw Error("Sign in as an athlete first");
  return checked(
    await db.rpc("grit_cards", {
      credential: session,
      op,
      target,
      card_id: cardId,
      message,
    }),
  );
}
export async function adjustGrit(target, entry, event, points, reason) {
  if (!db || family) throw Error("Coach sign-in required");
  return checked(
    await db.rpc("grit_adjust", { target, entry, event, points, reason }),
  );
}

export async function gritCardPreview(target) {
  if (!db || family || !target) throw Error("Coach sign-in required");
  return checked(await db.rpc("grit_card_preview", { target }));
}

const demoRuns = "grit-demo-run-attempts";
function demoStandings(target) {
  const rows = JSON.parse(localStorage.getItem(demoRuns) || "[]");
  const best = new Map();
  for (const row of rows) {
    if (!row.runner) continue;
    const key = row.division + row.runner;
    if (!best.has(key) || row.cs < best.get(key).cs) best.set(key, row);
  }
  const standings = [];
  for (const division of new Set(rows.map((row) => row.division))) {
    const group = [...best.values()]
      .filter((row) => row.division === division)
      .sort((a, b) => a.cs - b.cs || a.guest_name.localeCompare(b.guest_name));
    let rank = 0;
    group.forEach((row, i) => {
      if (i === 0 || group[i - 1].cs !== row.cs) rank = i + 1;
      standings.push({
        division,
        name: row.guest_name,
        sport: row.sport_name,
        cs: row.cs,
        rank,
        own: row.runner === target,
      });
    });
  }
  return standings;
}
export async function runStandings(target = null) {
  if (!db) return demoStandings(target || "Demo athlete");
  return checked(
    await db.rpc("grit_run_standings", {
      credential: family ? session : null,
      target,
    }),
  );
}
export async function saveRun(result) {
  if (db) return checked(await db.rpc("grit_run_save", result));
  const rows = JSON.parse(localStorage.getItem(demoRuns) || "[]");
  if (!rows.some((row) => row.attempt === result.attempt))
    localStorage.setItem(demoRuns, JSON.stringify([...rows, result]));
  return demoStandings(null);
}

export async function focusRpc(name, args={}) {
  return checked(await db.rpc(name,{...args,credential:family?session:null}));
}

export async function blueprint(op, target = null, payload = null) {
  if (db) return focusRpc("grit_blueprint", { op, target, payload });
  const key = "grit-blueprint-" + (target || "Demo athlete");
  const doneKey = key + "-" + new Date(Date.now() - ((new Date().getDay() + 6) % 7) * 86400000).toISOString().slice(0, 10);
  if (op === "publish") { localStorage.setItem(key, JSON.stringify(payload)); localStorage.removeItem(doneKey); }
  let completed = JSON.parse(localStorage.getItem(doneKey) || "[]");
  if (op === "complete") {
    completed = completed.filter((x) => x !== payload.key);
    if (payload.done) completed.push(payload.key);
    localStorage.setItem(doneKey, JSON.stringify(completed));
    const [day] = payload.key.split(':').map(Number), bp=JSON.parse(localStorage.getItem(key)||'null');
    const plan=bp?.outside_3day_plan_json?.[day];
    if(payload.done && plan?.length && plan.every((_,i)=>completed.includes(`${day}:${i}`))) await gritProgress('blueprint',target,{source:localWeek()+':'+day});
  }
  return { blueprint: JSON.parse(localStorage.getItem(key) || "null"), completed, metrics: JSON.parse(localStorage.getItem("wb-metrics") || "[]").filter((m) => m.athlete === (target || "Demo athlete")), profile: {} };
}

export async function assessmentHub(op, target = null, payload = null) {
  if (db) return focusRpc('grit_assessment_hub', {op, target, payload});
  const key = 'grit-assessments-' + (target || 'Demo athlete');
  const rows = JSON.parse(localStorage.getItem(key) || '[]');
  if (op === 'save') {
    const prs=assessmentPRs(payload.protocol,payload.results,rows);
    rows.unshift({...payload, recorded_at:new Date().toISOString()});
    localStorage.setItem(key, JSON.stringify(rows.slice(0, 20)));
    await gritProgress('assessment', target, {id:payload.id});
    const context=payload.results?.[0]?.context||{};const ratings=assessmentRatings(payload.protocol,payload.results,context.age,context.height);
    if(Object.keys(ratings).length)await gritProgress('assessed',target,ratings);
    for(const pr of prs)await gritProgress('pr',target,{source:`assessment:${payload.id}:${pr.index}`,attribute:pr.attribute});
  }
  return rows;
}

export async function gritProgress(op, target = null, payload = null) {
  if (db) return focusRpc('grit_progress_v2', {op, target, payload});
  const key = 'grit-progress-' + (target || 'Demo athlete');
  const state = JSON.parse(localStorage.getItem(key) || '{"events":[],"checks":[],"baselines":[]}');
  const week=localWeek(), xpFor=name=>state.events.filter(e=>e.attribute===name).reduce((n,e)=>n+e.points,0);
  let added=0;
  if(op==='baseline') {
    if (!payload || Object.keys(payload).length!==6 || attributes.some(a=>!Number.isInteger(payload[a])||payload[a]<0||payload[a]>99)) throw Error('Enter six ratings from 0 to 99');
    state.changes=state.baselines.map(a=>({name:a.name,previous:Math.min(99,a.baseline+Math.floor(Math.max(0,xpFor(a.name)-a.baselineXp)/300)),current:payload[a.name]}));
    state.baselines=attributes.map(name=>({name,baseline:payload[name],baselineXp:xpFor(name)}));
  } else if(op==='check') {
    if(!Number.isInteger(payload.day)||payload.day<0||payload.day>2||!Number.isInteger(payload.item)||payload.item<0||payload.item>4)throw Error('Invalid checkoff');
    state.checks=state.checks.filter(c=>!(c.week===week&&c.day===payload.day&&c.item===payload.item));
    if(payload.done)state.checks.push({week,day:payload.day,item:payload.item});
  } else if(op==='complete') {
    const day=payload.day;
    if(!Number.isInteger(day)||day<0||day>2)throw Error('Invalid day');
    if(state.checks.filter(c=>c.week===week&&c.day===day).length!==5)throw Error('Complete all five blocks first');
    const source=week+':'+day, attribute=['Speed','Complete Body Control','Explosive Power'][day];
    if(!state.events.some(e=>e.kind==='foundation'&&e.source===source)) {
      const rows=state.baselines.map(a=>({...a,xp:xpFor(a.name)}));
      added=priorities(rows).includes(attribute)?200:100;
      state.events.push({kind:'foundation',source,attribute,points:added});
    }
  } else if(op==='assessed') {
    const changes=[];for(const [name,value] of Object.entries(payload||{})){if(!attributes.includes(name)||!Number.isInteger(value)||value<50||value>99)continue;const old=state.baselines.find(x=>x.name===name);if(old)changes.push({name,previous:Math.min(99,old.baseline+Math.floor(Math.max(0,xpFor(name)-old.baselineXp)/300)),current:value});state.baselines=state.baselines.filter(x=>x.name!==name);state.baselines.push({name,baseline:value,baselineXp:xpFor(name)})}state.changes=[...(state.changes||[]).filter(x=>!changes.some(c=>c.name===x.name)),...changes];
  } else if(op==='workout'||op==='blueprint'||op==='pr'||op==='turf') {
    if(!payload?.source)throw Error('Missing event source');
    if(!state.events.some(e=>e.kind===op&&e.source===payload.source)){
      const attribute=payload.attribute||null,rows=state.baselines.map(a=>({...a,xp:xpFor(a.name)}));
      added=['workout','turf'].includes(op)&&attribute&&priorities(rows).includes(attribute)?200:100;
      state.events.push({kind:op,source:payload.source,attribute,points:added});
    }
  } else if(op==='assessment') {
    if(!state.events.some(e=>e.kind==='assessment'&&e.source===payload.id))state.events.push({kind:'assessment',source:payload.id,points:200});
  } else if(op!=='load')throw Error('Invalid operation');
  localStorage.setItem(key,JSON.stringify(state));
  return {added,total:state.events.reduce((n,e)=>n+e.points,0), attributes:state.baselines.map(a=>({...a,xp:xpFor(a.name)})),checks:state.checks.filter(c=>c.week===week).map(c=>[c.day,c.item]),completed:state.events.filter(e=>e.kind==='foundation'&&e.source.startsWith(week+':')).map(e=>e.source),week};
}

export async function quickAddAthlete(name, age, sport) {
  name=name.trim(); sport=sport.trim(); age=Number(age);
  if (!name || name.length>100 || !Number.isInteger(age) || age<5 || age>100 || !sport || sport.length>80) throw Error('Enter a name, age (5–100), and primary sport.');
  if(db) return checked(await db.rpc('grit_quick_athlete',{name,age,sport}));
  const rows=JSON.parse(localStorage.getItem('grit-quick-athletes')||'[]');
  const person={id:crypto.randomUUID(),name,age,sport};
  localStorage.setItem('grit-quick-athletes',JSON.stringify([...rows,person]));
  return person;
}

export async function ratingChanges(target=null) {
 if(db)return focusRpc('grit_rating_changes',{target});
 return JSON.parse(localStorage.getItem('grit-progress-'+(target||'Demo athlete'))||'{}').changes||[];
}

export async function recordBenchmark(target,metric,years,value,efficiency=null){
 const standard=standards.find(s=>s.key===metric), score=['baseballMph','softballMph'].includes(metric)?pitchingRating(metric,value,efficiency,years):scoreMetric(metric,value,years);
 if(!standard||score===null||Number(value)>10000||(['hopFlow','hipControl'].includes(metric)&&(Number(value)<1||Number(value)>5))||(metric==='hopSymmetry'&&Number(value)>100))throw Error('Enter a valid measurement and age.');
 const entry=crypto.randomUUID();if(db)return checked(await db.rpc('grit_record_benchmark',{target,entry,metric,years:Number(years),value:Number(value),efficiency:efficiency===''||efficiency==null?null:Number(efficiency)}));
 const key='grit-benchmarks-'+(target||'Demo athlete'),rows=JSON.parse(localStorage.getItem(key)||'[]'),previous=rows.filter(r=>r.metric===metric),lower=standard.direction==='lower',best=previous.length?(lower?Math.min:Math.max)(...previous.map(r=>r.value)):null,pr=best!==null&&(lower?Number(value)<best:Number(value)>best);
 rows.push({metric,value:Number(value),years:Number(years)});localStorage.setItem(key,JSON.stringify(rows));await gritProgress('assessed',target,{[standard.attribute]:Math.round(score)});if(pr)await gritProgress('pr',target,{source:'benchmark:'+entry,attribute:standard.attribute});return {attribute:standard.attribute,rating:Math.round(score),pr};
}

export async function completeTurf(target,goal){
 if(db)return focusRpc('grit_turf_complete',{target,goal});
 const attribute=({'First-step acceleration':'Speed','Top-end speed':'Speed','Quickness & footwork':'Speed','Change of direction':'Awareness & Reaction','True agility':'Awareness & Reaction','Body control':'Complete Body Control'})[goal];
 if(!attribute)throw Error('Invalid Turf focus');
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Detroit',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 return gritProgress('turf',target,{source:day,attribute});
}
