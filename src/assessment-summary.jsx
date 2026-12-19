import React, {useEffect,useState} from 'react';
import {assessmentHub} from './auth';
import {protocols} from './assessment-protocols';
export function AssessmentSummary({target=null, enabled=true}) {
 const [latest,setLatest]=useState(null);
 useEffect(()=>{let active=true;setLatest(null);if(!enabled)return;assessmentHub('load',target).then(rows=>{if(active)setLatest(rows[0]||null)}).catch(()=>{});return()=>{active=false}},[target,enabled]);
 if(!latest)return null;
 const notes=latest.results.flatMap(t=>(t.analysis||[]).filter(x=>/alert|below 90%/.test(x)).map(x=>`${t.name}: ${x}`));
 const type=protocols[latest.protocol]?.title || 'Assessment';
 return <section className="bp-card"><small>LATEST ASSESSMENT · COACH REVIEW</small><h2>Diagnostic overview</h2><p>{type} recorded {new Date(latest.recorded_at).toLocaleDateString()}. Review the full test results with your coach before changing training.</p>{notes.length?<><p>Areas to review:</p><ul>{notes.map(n=><li key={n}>{n}</li>)}</ul></>:<p>No asymmetry threshold alerts were recorded in this assessment. This is not a diagnosis or a complete movement evaluation.</p>}</section>
}
