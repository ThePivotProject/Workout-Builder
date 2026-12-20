import React, { useEffect, useRef, useState } from "react";
import { Foundation } from "./foundation";
import { Pamphlet } from "./pamphlet";
import { downloadBlueprint } from "./blueprint-package";
import { mindsetTitle, mindsetMotto, mindsetCommitment, mindsetRecovery } from "./blueprint-mindset";
import { shownRating } from "./progress-model";
import { ProgressCard } from "./progress";
import { AssessmentSummary } from "./assessment-summary";
import { blueprint, assessmentHub, gritProgress } from "./auth";
import {progressMessage} from "./progress-model";
import { draftFromAssessment } from "./assessment-draft";
import { library, byId } from "./library";
import { media } from "./assets";
import { tests } from "./metrics";
import "./blueprint.css";

const options = library.filter(e => e.gear === "Bodyweight" && (e.places.includes("Home") || e.places.includes("Field")));
const blank = () => ({coach_overview_note:"", strengths_json:[], growth_priorities_json:[], mindset_tempo_cues:[], longevity_plan_text:"", sport_focus_text:"", metrics_snapshot_json:[], outside_3day_plan_json:[0,1,2].map(() => [])});
const seed = [["split-squat","adductor-rock","dead-bug"],["push-up","side-plank","hip-flexor-release"],["broad-jump","skater-bound","adductor-lift"]].map(day => day.filter(id => byId[id]).map(id => ({id, dose:"2 sets × 6 reps · 3-sec lower; move with control"})));
const tags = s => s.split(/[,\n]/).map(x => x.trim()).filter(Boolean);
const list = a => (a || []).join(", ");
function generate(text, name, sport) {
  const t=text.toLowerCase(), pick=(words)=>words.filter(([re])=>re.test(t)).map(([,v])=>v);
  const strengths=pick([[/quad dominant|quad-dominant/,"Quad-dominant power"],[/strong lower body|lower body.*strong/,"Strong lower body"]]);
  const growth=pick([[/stabiliz/,"Stabilizer strength"],[/adductor/,"Adductor strength"],[/hip flexor/,"Hip flexor command"],[/upper.body/,"Upper-body strength"]]);
  const cues=pick([[/body flow|movement flow/,"Body flow"],[/slow|intentional|tempo/,"Slow, intentional tempo"],[/confidence|swagger/,"Confidence and swagger"]]);
  return {...blank(), strengths_json:strengths, growth_priorities_json:growth, mindset_tempo_cues:cues,
    coach_overview_note:`${name}, build on ${strengths.length ? list(strengths).toLowerCase() : "the strengths you bring"}. ${growth.length ? `We will develop ${list(growth).toLowerCase()} together.` : "Keep practicing strong, controlled movement."} ${cues.length ? `Bring ${list(cues).toLowerCase()} to every rep.` : "Own your progress, one rep at a time."}`,
    longevity_plan_text:"Build hip and shoulder durability with controlled movement, strong deceleration and a slow lowering phase. Keep each rep smooth through the season.",
    sport_focus_text:`Use controlled landings, acceleration and stable positions to support your ${sport || "sport"} movement. Track your tests with your coach.`, outside_3day_plan_json:seed.map(d=>d.map(x=>({...x})))};
}
const stampDays=(days,minutes)=>days.map((day,i)=>day.map((item,j)=>j===0?{...item,day_title:item.day_title||`Day ${i+1} · Athletic development`,duration_minutes:item.duration_minutes||minutes}:item));
function Card({children, className=""}) { return <section className={'bp-card '+className}>{children}</section>; }
function Pills({items, empty}) {return items?.length ? <div className="bp-pills">{items.map((x,i)=><span key={i}>{x}</span>)}</div> : <p>{empty}</p>;}
export function BlueprintHome({profile, target, metrics=[], go, preview}) {
  const [pamphlet,setPamphlet]=useState(null), [unroll,setUnroll]=useState(0), [packageProgress,setPackageProgress]=useState(null), [completing,setCompleting]=useState(false);
  const [data,setData]=useState(null), [error,setError]=useState(""), [how,setHow]=useState(null), [history,setHistory]=useState(false), [progressRevision,setProgressRevision]=useState(0), [completionNotice,setCompletionNotice]=useState("");
  useEffect(()=>{let active=true; setData(null); blueprint("load",target).then(x=>{if(active)setData(x)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[target]);
  useEffect(()=>{if(!preview)gritProgress('load',target).then(setPackageProgress).catch(()=>setPackageProgress(null))},[target,preview,progressRevision]);
  const b=data?.blueprint, p={...profile,...data?.profile}, rows=data?.metrics || metrics;
  const metricIds=["broad","vertical","firstStep","dash20","swing"];
  const ratings=Array.isArray(packageProgress?.attributes)?packageProgress.attributes:[];
  const overall=ratings.length===6?Math.round(ratings.reduce((sum,a)=>sum+shownRating(a),0)/6):null;
  async function completeDay(day){
    if(completing||preview)return;
    setCompleting(true);setCompletionNotice('');
    try{
      let before=null;try{before=await gritProgress('load',target)}catch{}
      let result=data;for(let i=0;i<(b.outside_3day_plan_json[day]||[]).length;i++)if(!result.completed?.includes(`${day}:${i}`))result=await blueprint('complete',target,{key:`${day}:${i}`,done:true});
      setData(result);
      try{const after=await gritProgress('load',target);setPackageProgress(after);setCompletionNotice(progressMessage(before,after)||'Workout completed.');setProgressRevision(n=>n+1)}catch{setCompletionNotice('Workout completed. XP could not be refreshed.')}
    }catch(e){setError(`Could not complete every exercise: ${e.message}. Try again to finish.`)}finally{setCompleting(false)}
  }
  async function complete(key,done){try{let before=null;try{before=await gritProgress('load',target)}catch{}setData(await blueprint("complete",target,{key,done}));try{const msg=progressMessage(before,await gritProgress('load',target));if(msg){setCompletionNotice(msg);setProgressRevision(n=>n+1)}}catch{}}catch(e){setError(e.message)}}
  return <div className="blueprint">
    <div key={unroll} className="bp-unroll bp-sheet"><Card className="bp-hero"><small>YOUR DEVELOPMENT · YOUR GAME</small><h1>YOUR GRIT BLUEPRINT</h1><div className="bp-athlete-identity"><img src={p?.photo || "./earned.webp"} alt=""/><h2>{p?.name || "Athlete"}</h2></div><div className="bp-pills"><span>{p?.sport || "Sport not set"}</span><span>{p?.ageDivision || "Age division not set"}</span><span>{p?.experience || "Level not set"}</span></div>
      <button onClick={()=>setUnroll(n=>n+1)} aria-label="Replay blueprint unroll">↻ Replay unroll</button> <button className="hot" onClick={()=>downloadBlueprint({profile:p,blueprint:b,metrics:rows,progress:packageProgress})}>Download Blueprint Package</button><h3>Coach’s Blueprint Overview</h3><p>{b?.coach_overview_note || "Your coach’s personalized blueprint will appear here once it is approved and published."}</p>{b?.coach_overview_note && <button onClick={()=>window.speechSynthesis?.speak(new SpeechSynthesisUtterance(b.coach_overview_note))}>🔊 Listen</button>}<div className="bp-hero-stats"><div><small>OVERALL RATING</small><strong>{overall===null?"—":overall}</strong><span>{overall===null?"Complete all six ratings":"OVR / 99"}</span></div><div><small>FOCUS PILLARS</small><strong>{b?.growth_priorities_json?.length?b.growth_priorities_json.join(" · "):"Your foundation"}</strong><span>{b?"Coach selected":"Ready to build"}</span></div></div></Card></div>
    {error && <p role="alert">{error}</p>}{!data && !error && <p>Loading your blueprint…</p>}
    {completionNotice && <p role="status">{completionNotice}</p>}
    <ProgressCard target={target} preview={preview} revision={progressRevision}/>
    <Card className="bp-mindset"><small>01 / THE GRIT MINDSET</small><h2>{mindsetTitle}</h2><strong className="bp-motto">{mindsetMotto}</strong><p>{mindsetCommitment}</p><p className="bp-recovery">{mindsetRecovery}</p>{b?.mindset_tempo_cues?.length>0&&<><h3>Your coach’s cues</h3><Pills items={b?.mindset_tempo_cues}/></>}</Card>
    <AssessmentSummary target={target} enabled={!preview || !!target}/>
    {((data && !b) || error) && <Foundation target={target} preview={preview} onProgress={()=>setProgressRevision(x=>x+1)}/>}
    {<><div className="bp-grid"><Card><small>01 / ATHLETIC PROFILE</small><h2>Built-in strengths</h2><Pills items={b?.strengths_json} empty="Your coach will add your strengths."/><h3>Movement & stability priorities</h3><Pills items={b?.growth_priorities_json} empty="Your coach will add your priorities."/><h3>Movement & mindset</h3><Pills items={b?.mindset_tempo_cues} empty="Your coach will add your cues."/></Card>
    <Card><small>02 / TESTING SNAPSHOT</small><h2>Your core GRIT metrics</h2>{metricIds.map(id=>{const all=rows.filter(r=>r.test===id).sort((a,c)=>c.measured.localeCompare(a.measured));const lower=id==='dash20'; const best=all.length?(lower?Math.min:Math.max)(...all.map(r=>Number(r.value))):null;return <div className="bp-metric" key={id}><span>{tests[id]?.[0] || id}</span><strong>{all[0] ? `${all[0].value} ${tests[id]?.[1] || ''}` : '—'}</strong><small>{best===null?'No test yet':`PR ${best} · ${all.length>1 && (lower ? +all[0].value < +all[1].value : +all[0].value > +all[1].value) ? '↑' : '→'}`}</small></div>})}<button onClick={()=>setHistory(!history)}>View metrics & history</button>{history && <div><h3>Test history</h3>{rows.length ? rows.map((r,i)=><p key={i}>{tests[r.test]?.[0] || r.test} · {r.value} {tests[r.test]?.[1] || ""} · {r.measured}</p>) : <p>No results yet.</p>}</div>}</Card></div>
    <div className="bp-grid"><Card><small>03 / IN-SPORT CARRYOVER</small><h2>Training that transfers</h2><p>{b?.sport_focus_text || "Your coach will add your sport focus."}</p></Card><Card><small>03 / LONGEVITY</small><h2>Built for the long game</h2><p>{b?.longevity_plan_text || "Your coach will add your sustainability focus."}</p></Card></div>
    {b && <Card><small>04 / OUTSIDE THE BUILDING</small><h2>Your 3 days per week</h2><div className="bp-days">{(b.outside_3day_plan_json || []).map((day,i)=><article className="bp-day-tile" key={i}><small>DAY {i+1} · OUTSIDE</small><h3>{day[0]?.day_title || `Coach-prescribed day ${i+1}`}</h3><p>{day[0]?.duration_minutes ? `${day[0].duration_minutes===60?"1h":day[0].duration_minutes+"m"} · Outside` : "Duration: Coach prescribed"}</p><button onClick={()=>setPamphlet(i)} disabled={!day.length}>Open Pamphlet View</button></article>)}</div></Card>}</>}
    {pamphlet!==null&&b&&<Pamphlet title={`Day ${pamphlet+1}`} items={b.outside_3day_plan_json[pamphlet]} completed={(b.outside_3day_plan_json[pamphlet]||[]).map((_,i)=>i).filter(i=>data.completed?.includes(pamphlet+':'+i))} preview={preview} onToggle={(i,done)=>complete(pamphlet+':'+i,done)} onComplete={()=>completeDay(pamphlet)} canComplete={!completing && !!b.outside_3day_plan_json[pamphlet]?.length} done={b.outside_3day_plan_json[pamphlet]?.every((_,i)=>data.completed?.includes(pamphlet+':'+i))} notice={completionNotice} onClose={()=>setPamphlet(null)}/>}
    {how && <div className="bp-modal" role="dialog" aria-modal="true" aria-label={how.name}><div className="bp-card"><h2>{how.name}</h2><ol><li>{how.start}</li><li>{how.action}</li><li>{how.finish}</li></ol><p>{how.safety}</p><button onClick={()=>setHow(null)}>Close</button></div></div>}
  </div>;
}
export function BlueprintBuilder({people, notify, initialTarget="", draftFromLatest=false, onSingle}) {
 const [target,setTarget]=useState(initialTarget), [form,setForm]=useState(blank), [transcript,setTranscript]=useState(''), [busy,setBusy]=useState(false), [loading,setLoading]=useState(false), [notice,setNotice]=useState(''), [minutes,setMinutes]=useState(30);
 const skipLoad=useRef(false), recognition=useRef(null);
 const [listening,setListening]=useState(false), [interim,setInterim]=useState('');
 useEffect(()=>()=>recognition.current?.abort(),[]);
 useEffect(()=>{if(skipLoad.current){skipLoad.current=false;return} if(!target){setForm(blank());return} let active=true;setLoading(true);setForm(blank());blueprint('load',target).then(async d=>{let form=d.blueprint || blank();if(draftFromLatest && target===initialTarget){try{const rows=await assessmentHub('load',target), draft=draftFromAssessment(rows[0],30);form={...form,coach_overview_note:draft.overview,growth_priorities_json:draft.priorities,outside_3day_plan_json:stampDays(draft.days,30)};if(active)setNotice('Assessment draft ready. Review all notes and exercises before publishing.')}catch(e){if(active)setNotice(e.message)}}if(active){setForm(form);setLoading(false)}}).catch(e=>{if(active){setNotice(e.message);setLoading(false)}});return()=>{active=false}},[target]);
 const field=(key,label)=><label>{label}<textarea value={form[key] || ''} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>;
 const tagField=(key,label)=><label>{label} <small>(comma separated)</small><input value={list(form[key])} onChange={e=>setForm({...form,[key]:e.target.value.split(',')})} onBlur={()=>setForm(f=>({...f,[key]:tags(list(f[key]))}))}/></label>;
 function dictate(){if(listening){recognition.current?.stop();return}const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;if(!Recognition){setNotice('Voice dictation is unavailable in this browser. Type your notes below.');return}const r=new Recognition();recognition.current=r;r.lang='en-US';r.continuous=true;r.interimResults=true;let base=transcript.trim();r.onstart=()=>{setListening(true);setNotice('Listening… speak your coaching notes.')};r.onresult=e=>{let final='',partial='';for(let i=0;i<e.results.length;i++){const result=e.results[i];if(result.isFinal)final+=result[0].transcript+' ';else partial+=result[0].transcript}setTranscript([base,final.trim()].filter(Boolean).join(' '));setInterim(partial)};r.onerror=e=>{setNotice(e.error==='not-allowed'?'Microphone permission blocked. Allow microphone access in browser settings or type your notes.':'Dictation stopped: '+e.error+'. You can type your notes.');setListening(false)};r.onend=()=>{setListening(false);setInterim('')};try{r.start()}catch{setNotice('Microphone could not start. Check permissions or type your notes.')}}
 async function generateDraft(){
  const match=transcript.match(/outline\s+(.+?)(?:’s|'s)\s+grit\s+(?:blueprint|plan)/i);
  const found=people.find(p=>p.name && transcript.toLowerCase().includes(p.name.toLowerCase())) || (match && people.find(p=>p.name.toLowerCase()===match[1].trim().toLowerCase()));
  if(match&&!found){setNotice('Name not found in roster. Check the name or select an athlete and edit the notes.');return}
  const chosen=found?.id || target;
  if(!chosen){setNotice('Select an athlete first.');return}
  try {
    const details=await blueprint('load',chosen);
    if(chosen!==target){skipLoad.current=true;setTarget(chosen)}
    const draft=generate(transcript,people.find(p=>p.id===chosen)?.name || 'Athlete',details.profile?.sport);setForm({...draft,outside_3day_plan_json:stampDays(draft.outside_3day_plan_json,minutes),metrics_snapshot_json:(details.metrics || []).slice(0,5)});
    setNotice('Draft generated. Review every field and exercise before publishing.');
  } catch(e){setNotice(e.message)}
 }
 async function fromAssessment(){
  if(!target){setNotice('Select an athlete first.');return}
  setBusy(true);try{const rows=await assessmentHub('load',target);const result=draftFromAssessment(rows[0],minutes);setForm(f=>({...f,coach_overview_note:result.overview,growth_priorities_json:result.priorities,outside_3day_plan_json:stampDays(result.days,minutes)}));setNotice('Assessment-based draft ready. Review every exercise and note before publishing.')}catch(e){setNotice(e.message)}finally{setBusy(false)}
 }
 async function publish(){if(!target || loading)return;if(!form.coach_overview_note.trim() || form.outside_3day_plan_json.some(day=>!day.length || day.some(item=>!item.dose.trim()))){setNotice('Add an overview and at least one exercise with a prescription for each day before publishing.');return}setBusy(true);try{await blueprint('publish',target,{...form,strengths_json:form.strengths_json.map(x=>x.trim()).filter(Boolean),growth_priorities_json:form.growth_priorities_json.map(x=>x.trim()).filter(Boolean),mindset_tempo_cues:form.mindset_tempo_cues.map(x=>x.trim()).filter(Boolean)});notify('Blueprint published');setNotice('Published to athlete home.')}catch(e){setNotice(e.message)}finally{setBusy(false)}}
 return <details className="bp-builder" open={draftFromLatest || undefined}><summary>Create / Update Your GRIT Blueprint</summary><div className="blueprint"><Card><label>Athlete<select value={target} onChange={e=>{setTarget(e.target.value);setNotice('')}}><option value="">Choose athlete</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button onClick={dictate}>🎙 {listening?'Stop listening':'Dictate coaching notes'}</button>{interim && <p aria-live="polite">Listening: {interim}</p>}<label>Coaching notes<textarea value={transcript} onChange={e=>setTranscript(e.target.value)} placeholder="Outline athlete’s GRIT Blueprint…"/></label><button onClick={generateDraft}>Generate editable draft</button><label>Assessment draft duration<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option></select></label><button disabled={busy||loading} onClick={fromAssessment}>Draft from latest assessment</button>{notice && <p role="status">{notice}</p>}</Card>
 {target && <><Card><h2>Coach review</h2>{field('coach_overview_note','Coach’s Blueprint Overview')}{tagField('strengths_json','Built-in strengths')}{tagField('growth_priorities_json','Movement & stability priorities')}{tagField('mindset_tempo_cues','Movement & mindset cues')}{field('sport_focus_text','Sport-specific carryover')}{field('longevity_plan_text','Longevity & sustainability')}</Card><Card><h2>3-day outside plan</h2>{form.outside_3day_plan_json.map((day,i)=><div key={i}><h3>Day {i+1}</h3>{day.length>0&&<div className="bp-day-fields"><label>Day title<input value={day[0].day_title||''} placeholder={`Coach-prescribed day ${i+1}`} onChange={e=>{const next=structuredClone(form.outside_3day_plan_json);next[i][0].day_title=e.target.value;setForm({...form,outside_3day_plan_json:next})}}/></label><label>Duration<select value={day[0].duration_minutes||''} onChange={e=>{const next=structuredClone(form.outside_3day_plan_json);next[i][0].duration_minutes=e.target.value?Number(e.target.value):null;setForm({...form,outside_3day_plan_json:next})}}><option value="">Coach prescribed</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option></select></label></div>}{day.map((item,j)=><div className="bp-edit" key={j}><label>Exercise<select value={item.id} onChange={e=>{const next=structuredClone(form.outside_3day_plan_json);next[i][j].id=e.target.value;setForm({...form,outside_3day_plan_json:next})}}>{options.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><label>Sets, reps & tempo<input value={item.dose} onChange={e=>{const next=structuredClone(form.outside_3day_plan_json);next[i][j].dose=e.target.value;setForm({...form,outside_3day_plan_json:next})}}/></label><button onClick={()=>{const next=structuredClone(form.outside_3day_plan_json);const meta=j===0?{day_title:next[i][0].day_title,duration_minutes:next[i][0].duration_minutes}:null;next[i].splice(j,1);if(meta&&next[i][0])Object.assign(next[i][0],meta);setForm({...form,outside_3day_plan_json:next})}}>Remove</button></div>)}<button onClick={()=>{const next=structuredClone(form.outside_3day_plan_json);next[i].push({id:options[0].id,dose:''});setForm({...form,outside_3day_plan_json:next})}}>Add exercise</button></div>)}</Card>{onSingle&&<button disabled={busy||loading||!form.outside_3day_plan_json[0]?.length} onClick={()=>onSingle(target,form.outside_3day_plan_json[0],minutes)}>Review day 1 as a single workout</button>}<button className="hot" disabled={busy || loading} onClick={publish}>Approve & Publish to Athlete Home</button></>}</div></details>;
}
