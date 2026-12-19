// Suggestions are starting points for a coach, not automatic diagnoses or prescriptions.
export function draftFromAssessment(row, minutes=30) {
 if(!row || !['complete','turf'].includes(row.protocol) || !Array.isArray(row.results))throw Error('No assessment available');
 const alerts=row.results.flatMap(r=>r.analysis||[]).filter(x=>/alert|below 90%/.test(x));
 const mobility=row.protocol==='turf' ? Number(row.results[5]?.values?.[2])<=2 : Number(row.results[0]?.values?.[0])<=2 || Number(row.results[0]?.values?.[1])<=2;
 const stability=alerts.length>0||mobility;
 const days=[['ankle-rocks','dead-bug','split-squat','broad-jump','falling-start'],['open-book','side-plank','push-up','skater-bound','lateral-shuffle'],['inchworm','airplane-hold','single-leg-rdl','squat-jump','drop-step']];
 if(stability){days[0][3]='snap-down';days[1][3]='lateral-shift';days[2][3]='single-hop-stick'}
 const sets=minutes===60?4:minutes===45?3:2;
 return {overview:`Latest ${row.protocol==='turf'?'Turf':'Complete Athlete'} assessment: ${alerts.length?`${alerts.length} side-to-side alert${alerts.length===1?'':'s'} to review.`:'no configured side-to-side alerts.'} ${mobility?'A movement-control score was low and needs coach review.':''} This draft is a starting point; review technique, readiness, space, and recovery before publishing.`,priorities:stability?['Movement control','Side-to-side symmetry']:['Movement quality','Speed and strength'],days:days.map(day=>day.map((id,i)=>({id,dose:i>=3?`${sets} sets × 4 quality reps · full recovery`:`${sets} sets × 6 controlled reps`})))};
}
