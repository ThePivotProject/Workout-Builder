const time = (label) => ({label, type:'number', step:'0.01', min:0.01});
const rating = (label) => ({label, type:'number', step:1, min:1, max:5});
const check = (label) => ({label, type:'checkbox'});
const count = (label) => ({label, type:'number', step:1, min:0});
export const protocols = {
 complete: {title:'Complete Athlete 10-Test Assessment', tests:[
  {name:'4-Sec Slow-Tempo Single-Leg Squat to Box / Touchdown', fields:[rating('Left · tempo & knee tracking (1–5)'),rating('Right · tempo & knee tracking (1–5)')]},
  {name:'Rotational Med-Ball Scoop Toss & Stick', fields:[rating('Left · hip lead & neutral spine (1–5)'),rating('Right · hip lead & neutral spine (1–5)')]},
  {name:'Forearm Plank with Opposite Arm/Leg Reach', fields:[{...count('Clean reaches left (of 4)'),max:4},{...count('Clean reaches right (of 4)'),max:4},check('Lumbar and pelvis stayed stable')]},
  {name:'Ladder In-and-Outs × Reverse into 5-Yard Burst', fields:[time('Time (seconds)'),count('Rung touches')], penalty:true},
  {name:'Reactive 5-10-5 Mirror / Cue Shuttle', fields:[time('Left time (seconds)'),time('Right time (seconds)')], symmetry:'time'},
  {name:'Broad Jump into Immediate 90° Lateral Cut & Stick', fields:[time('Distance (inches)'),check('Left cut · held 2-second stick'),check('Right cut · held 2-second stick')]},
  {name:'Overhead Med-Ball Reverse Lunge into Rotational Slam', fields:[rating('Left · anti-extension & flow (1–5)'),rating('Right · anti-extension & flow (1–5)')]},
  {name:'15-Second Reactive 4-Cone Chaos Box', fields:[count('Clean touches'),check('Posture maintained')], countdown:15},
  {name:'Lateral Ladder Icky Shuffle × Reverse into 10-Yard Diagonal Sprint', fields:[time('Left time (seconds)'),time('Right time (seconds)'),count('Rung touches')],penalty:true},
  {name:'Symmetry & Movement Flow Summary', fields:[{label:'Coach observations and next steps',type:'text'}], summary:true},
 ]},
 turf: {title:'GRIT on Turf 7-Test Agility, Stability & COD Assessment',tests:[
  {name:'5-10-5 Pro Agility Shuttle',fields:[time('Left time (seconds)'),time('Right time (seconds)')],symmetry:'time'},
  {name:'Lateral Bound & Stick Test',fields:[time('Left distance (inches)'),time('Right distance (inches)'),check('Left · 2-second stick, knee aligned'),check('Right · 2-second stick, knee aligned')]},
  {name:'Single-Leg Triple Hop for Distance & Stick',fields:[time('Left distance (inches)'),time('Right distance (inches)'),{...rating('Body flow (1–5)'),step:'0.1'}],symmetry:'distance'},
  {name:'Reactive 4-Cone Mirror / Cue Drill',fields:[count('Clean touches'),check('Hip height maintained')],countdown:10},
  {name:'10-Yard First-Step Burst',fields:[time('Time (seconds)'),check('Approx. 45° shin angle observed')]},
  {name:'Hip Mobility, Flexor Command & Pelvic Control',fields:[{label:'Part A',type:'select',options:['90/90 Hip Switches','Kneeling Hip Flexor Drive']},{label:'Part B',type:'select',options:['Single-Leg Hip Airplane','Gate Opener']},{...rating('Movement control (1–5)'),step:'0.1'}]},
  {name:'Ladder Foot Quickness & Accuracy',fields:[time('Time (seconds)'),count('Rung touches'),check('Posture maintained')],penalty:true},
 ]},
};
export function analysisFor(test, values={}) {
 const nums=test.fields.map((f,i)=>f.type==='number'&&values[i]!==''&&values[i]!=null?Number(values[i]):null);
 const out=[];
 if(test.penalty){const rung=test.fields.findIndex(f=>f.label==='Rung touches');const n=nums[rung]||0;test.fields.forEach((f,i)=>{if(f.label.includes('time')||f.label.startsWith('Time'))if(nums[i]!=null)out.push(`${f.label}: ${(nums[i]+n*.25).toFixed(2)} s adjusted`)});}
 if(test.symmetry && nums[0]!=null && nums[1]!=null){if(test.symmetry==='time'){const diff=Math.round(Math.abs(nums[0]-nums[1])*100)/100;out.push(`Side difference ${diff.toFixed(2)} s${diff>.18?' · asymmetry alert':''}`)}else if(Math.max(nums[0],nums[1])>0){const pct=100*Math.min(nums[0],nums[1])/Math.max(nums[0],nums[1]);out.push(`Symmetry ${pct.toFixed(1)}%${pct<90?' · below 90%':''}`)}}
 return out;
}
