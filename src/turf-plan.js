import {makeSession, drills} from './turf-data.js';
import {facilityDay, shiftDay} from './focus-program.js';
import {initial} from './workout.js';

export const turfRamp = {
 id:'turf-ramp', name:'RAMP turf warm-up', pillar:'warmup',
 setup:'Set a clear 10-yard lane and prepare your ankles and hips.',
 action:'Complete 10 low pogo contacts, hip mobility, and controlled hamstring walkouts.',
 finish:'Finish with two progressive 10-yard strides and rehearse today’s movement slowly.',
 swap:'Use a clear short lane and perform marching build-ups.', angle:0, distance:20,
};
export const turfById = Object.fromEntries([turfRamp,...drills].map(d=>[d.id,d]));
export function makeTurfPlan({sport,age,goal,duration,weeks,focus='',startDate=facilityDay()}) {
 const sessions=[];
 const mappedSport=({'Softball & Baseball':'Softball','Basketball & Volleyball':'Basketball','Football & Soccer':'General athletic performance'})[sport];
 const p={...initial,sport:mappedSport,age:age==='12 & Under'?12:age==='13–15'?14:age==='16–18'?17:18,minutes:duration,place:'Field'};
 for(let week=1;week<=weeks;week++) {
  const built=makeSession({sport,age,goal,duration,week,weeks});
  const date=shiftDay(startDate,7*(week-1));
  sessions.push({date,day:new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'short'}),week:week-1,phase:built.phase,location:'Outside / At-Home',goal,p,note:focus,turf:true,items:[{id:'turf-ramp',sets:1,reps:0,seconds:360,rest:0},...built.drills.map(d=>({id:d.id,sets:d.sets,reps:d.reps,seconds:0,rest:d.rest,distance:d.distance?`${d.distance} yd`:''}))]});
 }
 return {id:crypto.randomUUID(),name:`${sport} · GRIT on Turf`,sport:mappedSport,ageDivision:age,weeks,days:1,minutes:duration,startDate,program:weeks>1,p,objectives:sessions.map(s=>s.phase),sessions};
}
