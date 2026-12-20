import React, {useEffect,useState} from 'react';
import {byId} from './library';
import {Pamphlet} from './pamphlet';
import {foundationDays} from './foundation-data';
import {media} from './assets';
import {gritProgress} from './auth';
import {shownRating} from './progress-model';
import './foundation.css';
const days=foundationDays;
const curatedPhotos=new Set(['broad-jump','side-plank','skater-bound','squat-jump']);
const blocks = ['01 PRIME','02 STABILIZE','03 BUILD','04 GET GRITTY','05 REACT'];
export function Foundation({target=null,preview=false,onProgress=()=>{}}) {
 const [open,setOpen]=useState(false);
 const [day,setDay]=useState(0),[minutes,setMinutes]=useState(30),[how,setHow]=useState(null),[progress,setProgress]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{let active=true;if(preview)return;gritProgress('load',target).then(d=>{if(!d||!Array.isArray(d.checks)||!Array.isArray(d.completed))throw Error('Invalid progress response');if(active)setProgress(d)}).catch(()=>{if(active)setNotice('Checkoffs unavailable. Progress could not be loaded.')});return()=>{active=false}},[target,preview]);
 async function act(op,payload){setBusy(true);try{const result=await gritProgress(op,target,payload);setProgress(result);if(op==='complete'){const name=['Speed','Complete Body Control','Explosive Power'][day], attribute=result.attributes.find(a=>a.name===name);const detail=attribute?` · ${(attribute.xp-attribute.baselineXp)%300}/300 XP to ${name} ${Math.min(99,shownRating(attribute)+1)}`:'';setNotice(result.added?`+${result.added} XP · ${name}${result.added===200?' · 2× priority bonus':''}${detail}`:'This session was already completed this week.');onProgress();}else setNotice('')}catch(e){setNotice(`Could not save: ${e.message}`)}finally{setBusy(false)}}
 const checked=i=>progress?.checks.some(([d,j])=>d===day&&j===i), done=progress?.completed.includes(`${progress.week}:${day}`);
 return <section className="foundation"><div className="foundation-head"><small>STANDARD GRIT FOUNDATION PROGRAM — READY NOW</small><h2>Full-Body, Speed &amp; Plyos</h2><p>Three days per week · Allow recovery between sessions. Your coach’s published plan takes priority.</p></div><div className="foundation-tabs" aria-label="Session length">{[30,45,60].map(n=><button key={n} aria-pressed={minutes===n} onClick={()=>setMinutes(n)}>{n===60?'1h':`${n}m`}</button>)}</div><div className="bp-days">{days.map(([name],i)=><article className="bp-day-tile" key={name}><small>DAY {i+1} · FOUNDATION</small><h3>{name}</h3><p>{minutes===60?'1h':`${minutes}m`}</p><button onClick={()=>{setDay(i);setOpen(true)}}>Open Pamphlet View</button></article>)}</div>{notice&&<p role="status">{notice}</p>}{open&&<Pamphlet organized title={`Day ${day+1} · ${days[day][0]}`} items={days[day][1].map((id,i)=>({id,dose:`${minutes===30?'2':minutes===45?'3':'4'} sets · ${i>=3?'4–6 quality reps':'6–8 controlled reps'}`}))} completed={days[day][1].map((_,i)=>i).filter(checked)} preview={preview} onToggle={(i,done)=>act('check',{day,item:i,done})} onComplete={()=>act('complete',{day})} canComplete={!busy&&!!progress&&days[day][1].every((_,i)=>checked(i))} done={done} notice={notice} onClose={()=>setOpen(false)}/>}</section>;
}
