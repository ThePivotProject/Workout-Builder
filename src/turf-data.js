export const pillars = [
  ['acceleration','First-step acceleration','Explode from zero','01'],
  ['speed','Top-end speed','Move fast, stay tall','02'],
  ['quickness','Quickness & footwork','Win the ground','03'],
  ['cod','Change of direction','Own the cut','04'],
  ['agility','True agility','Read. React. Go.','05'],
  ['control','Body control','Control every position','06'],
];
const direction = 'Lifelike sports action photography inside a modern dark-slate indoor turf performance facility, deep emerald green synthetic turf with crisp white and brushed silver yard lines, dramatic overhead stadium rim lighting, athlete in charcoal and metallic silver compression gear wearing a subtle orange armband, sharp focus on biomechanics, 16:9 widescreen, no text overlays.';
// name, pillar, distance, reps, contacts, setup, action, finish, swap, angle, sport tags
const rows = [
['Split-stance burst','acceleration',5,4,0,'Place cones 5 yards apart; start in a low split stance.','Drive the ground back with powerful opposite arm action.','Sprint through the cone, then coast to a controlled stop.','Use shoes as cones and sprint 3 yards in a clear driveway.',0,'all'],
['Falling start','acceleration',10,3,0,'Stand tall, feet hip-width, 10 yards from the finish cone.','Fall forward from the ankles and punch into the first three steps.','Run through the finish and coast beyond it.','Lean into a wall, then perform three marching drives.',0,'all'],
['Half-kneeling reaction','acceleration',5,4,0,'Kneel with front foot down; place a cone 5 yards ahead.','On a partner’s visual or voice cue, push into a burst.','Run through the cone and decelerate gradually.','Start half-kneeling and drive to a chalk line 3 yards away.',0,'baseball football'],
['Wicket run','speed',15,2,0,'Set four low wickets 4 feet apart in a 15-yard lane.','Run tall over wickets with fast contacts and synced arms.','Run out past the final wicket and coast to a stop.','March over four chalk marks spaced 2 feet apart.',0,'all'],
['Fly-in sprint','speed',30,2,0,'Mark a 15-yard build and a 15-yard fly zone.','Build smoothly, then sprint tall and relaxed through the fly zone.','Coast for at least 10 yards beyond the finish.','Perform wall arm switches for 10 seconds with tall posture.',0,'football soccer'],
['Arm-action switches','speed',0,3,0,'Stand tall with elbows bent about 90 degrees.','Switch arms cheek-to-hip rapidly without twisting the trunk.','Slow the arms and reset posture before the next rep.','Perform the same drill seated on a chair.',0,'all'],
['Ladder in-and-out','quickness',0,3,12,'Place a ladder with rungs about 18 inches apart.','Step both feet in and out of each space with quick contacts.','Clear the final rung, slow down and reset.','Draw four chalk boxes or use floor-tape lines.',0,'basketball volleyball'],
['Pogo contacts','quickness',0,3,8,'Stand tall with feet under hips and space overhead.','Make small springy ankle hops, landing softly under the body.','Settle quietly with knees aligned over toes.','Use a chalk line for low two-foot hops in place.',0,'all'],
['Rapid switches','quickness',0,3,10,'Mark two foot positions 2 feet apart.','Switch feet quickly while keeping the torso tall.','Slow to stillness and reset your balance.','Use two strips of tape on a flat floor.',0,'baseball basketball'],
['45° plant and push','cod',10,3,0,'Set a cone 5 yards ahead and another 5 yards at 45°.','Approach under control, lower hips before planting and push to the exit.','Run through the exit and brake gradually.','Use water bottles 3 yards apart and walk through the cut.',45,'soccer football'],
['90° cut','cod',10,3,0,'Set a cone 5 yards ahead and an exit cone 5 yards to the side.','Shorten steps, sink hips, plant outside foot and push laterally.','Accelerate through the exit and coast down.','Use chalk marks 3 yards apart and rehearse at low speed.',90,'basketball soccer'],
['5-10-5 shuttle','cod',20,2,0,'Place three cones 5 yards apart; start at the middle.','Sprint 5 yards, cut 180°, run 10 yards, cut and return 5.','Cross the middle and slow down with short steps.','Set shoes 2 yards apart and use controlled direction changes.',180,'football baseball'],
['Mirror shuffle','agility',0,3,0,'Face a partner across a 5-yard lane, knees soft.','Mirror the partner’s unpredictable lateral movement for 10 seconds.','On stop, lower speed and settle into an athletic stance.','Mirror a partner in a clear 3-yard space.',90,'basketball volleyball'],
['Callout cut','agility',10,3,0,'Place left and right exit cones 5 yards from a center cone.','Approach the center; react to a late left or right call.','Cut toward the called cone and decelerate beyond it.','Use three shoes and a partner call in a small clear space.',90,'football soccer'],
['Outfield read','agility',10,3,0,'Set two cones 5 yards behind and to either side of the start.','React to a point, drop-step and crossover toward that cone.','Run through the cone and slow under control.','Practice a single drop-step toward a called direction.',45,'baseball'],
['Single-leg stick','control',0,3,6,'Stand on one leg with a clear landing area 2 feet ahead.','Bound forward lightly and land on the same leg.','Hold the landing for two seconds with knee over toes.','Step forward to a single-leg balance instead of bounding.',0,'volleyball basketball'],
['Rotational brake','control',0,3,6,'Stand in a split stance beside a line with hands in front.','Rotate hips and shoulders, then turn back under control.','Stop softly with hips level and knees aligned.','Use a chalk line and perform a slow standing pivot.',90,'baseball'],
['Lateral recovery','control',0,3,6,'Stand on one leg with a marker 2 feet to the side.','Step or hop laterally, regaining balance over the landing foot.','Hold for two seconds without the knee collapsing inward.','Step to the side and balance with a wall nearby.',90,'all'],
];
export const drills = rows.map(([name,pillar,distance,reps,contacts,setup,action,finish,swap,angle,sports], i)=>({id:`turf-${i+1}`,name,pillar,distance,reps,contacts,setup,action,finish,swap,angle,sports,sets:2,rest:75,effort: distance ? '95–100% max intent when mechanics are sound' : 'Crisp, controlled intent',drill_visual_url:'',image_prompt:`${direction} Depict an athlete performing ${name}, with the setup and movement clearly visible.`}));
export const ageRules = {'12 & Under':{yards:80,contacts:30,rest:90},'13–15':{yards:120,contacts:45,rest:75},'16–18':{yards:160,contacts:60,rest:75},'Adult':{yards:200,contacts:80,rest:60}};
export function makeSession({sport,age,goal="First-step acceleration",duration,week=1,weeks=1}) {
 const rule=ageRules[age]; const sportKey=({'Softball & Baseball':'baseball','Basketball & Volleyball':'basketball','Football & Soccer':'football'})[sport];
 const goalKey=pillars.find(p=>p[1].toLowerCase()===goal.toLowerCase())?.[0];
 const score=d=>Number(d.pillar===goalKey)*3+Number(d.sports.includes(sportKey));
 const pool=[...drills].sort((a,b)=>score(b)-score(a));
 const desired=duration===30?3:duration===45?4:5; const used=new Set(); const picked=[]; let yards=20,contacts=10,seconds=360; // Includes the warm-up strides, contacts and six minutes.
 const factor=weeks===1?1:week===weeks?0.65:Math.min(1,0.7+(week-1)*0.1);
 for(const d of pool){if(picked.length>=desired) break;if(used.has(d.pillar)) continue; let sets=Math.max(1,Math.floor(d.sets*factor)); let reps=d.reps; const rest=Math.max(d.rest,rule.rest); const time=()=>40+sets*reps*(10+rest); while(reps>0&&(yards+sets*reps*d.distance>rule.yards||contacts+sets*reps*d.contacts>rule.contacts||seconds+time()>duration*60)) reps--; if(!reps) continue; const item={...d,sets,reps,rest}; picked.push(item);used.add(d.pillar);yards+=sets*reps*d.distance;contacts+=sets*reps*d.contacts;seconds+=time();}
 return {sport,age,goal,duration,week,weeks,phase:weeks===1?'Single session':week===weeks?'Deload':week===1?'Ramp-up':'Progressive build',drills:picked,yards,contacts,seconds,limits:rule};
}
