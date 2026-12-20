import { checked, db, family, coach, household, respond, gritProgress } from "./auth";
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
    const snapshot = await load();
    const rows = snapshot[table];
    localStorage.setItem(
      "wb-" + table,
      JSON.stringify([row, ...rows.filter((r) => r.id !== row.id)]),
    );
    if(table==='metrics'){
      const previous=rows.filter(r=>r.athlete===row.athlete&&r.test===row.test&&r.method.toLowerCase()===row.method.toLowerCase()&&r.measured<=row.measured);
      const lower=['dash20','dash40'].includes(row.test), best=previous.length?(lower?Math.min:Math.max)(...previous.map(r=>Number(r.value))):null;
      if(best!==null&&(lower?row.value<best:row.value>best)){const attribute=({dash20:'Speed',dash40:'Speed',firstStep:'Speed',broad:'Explosive Power',vertical:'Explosive Power',swing:'Sport Velocity',birdDog:'Complete Body Control'})[row.test]||null;await gritProgress('pr',row.athlete,{source:row.id,attribute})}
    }
    if(table==='reports'&&['Ready','Low energy'].includes(row.body?.ready)&&!row.body?.short){
      const a=snapshot.assignments.find(a=>a.id===row.assignment), idx=row.body.index, session=a?.body?.sessions?.[idx];
      if(session?.items?.length&&session.items.every((_,i)=>row.body.done?.[i]==='Completed')){const goal=session.goal||a.body.primaryGoal;const attribute=({Faster:'Speed',Quicker:'Awareness & Reaction',Stronger:'Strength Ratio'})[goal]||null;await gritProgress('workout',a.athlete,{source:`${a.id}:${idx}`,attribute})}
    }
  } else if (table === "notes") {
    if (family) await respond(row.id, row.response);
    else checked(await db.rpc("grit_note", { payload: row }));
  } else if (family) await household("reports", row);
  else if (table === "metrics")
    checked(await db.rpc("grit_measure", { target: row.athlete, result: row }));
  else await coach(table, row.athlete, row.body);
  return load();
}
