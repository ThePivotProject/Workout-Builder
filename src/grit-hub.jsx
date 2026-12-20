import React, {useState} from 'react';
import {BlueprintBuilder} from './blueprint';
import {ProgressCard} from './progress';
import {AssessmentSummary} from './assessment-summary';
import {ProgramStudio} from './focus-ui';
import {Setup} from './components';
import {Turf} from './turf';
import './foundation.css';
export function GritBuilder({people,notify,go,singleSetup,extendedSetup,context,onSingle}) {
 const [mode,setMode]=useState(context?.mode||'voice'),[target,setTarget]=useState(context?.athleteId||''),[singleKind,setSingleKind]=useState('workout');
 return <section className="foundation"><small>COACH / CREATE</small><h1>GRIT Builder</h1><p>Choose what you want to create, then review before publishing.</p><div className="foundation-tabs" aria-label="Builder mode">{[['voice','Voice Dictate Blueprint & Plan'],['single','Single Workout'],['program','Multi-Week Program']].map(([id,label])=><button key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}</div>{mode==='voice'?<BlueprintBuilder people={people} notify={notify} initialTarget={context?.athleteId} draftFromLatest={!!context?.assessmentDraft} onSingle={onSingle}/>:mode==='single'?<div><h2>Single Workout</h2><div className="foundation-tabs"><button aria-pressed={singleKind==='workout'} onClick={()=>setSingleKind('workout')}>Workout</button><button aria-pressed={singleKind==='turf'} onClick={()=>setSingleKind('turf')}>Turf session</button></div>{singleKind==='workout'?<Setup {...singleSetup} program={false}/>:<Turf builderOnly people={people}/>}</div>:(context?.legacyProgram?<Setup {...extendedSetup} program/>:<ProgramStudio people={people} initialAthlete={context?.athleteId} launchTV={()=>go(18)}/>)}<div><h2>Athlete ratings</h2><label>Athlete <select value={target} onChange={e=>setTarget(e.target.value)}><option value="">Choose athlete</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><ProgressCard coach target={target}/><AssessmentSummary target={target} enabled={!!target}/></div></section>
}
