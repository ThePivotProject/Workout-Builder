export const attributes=['Speed','Strength Ratio','Complete Body Control','Explosive Power','Sport Velocity','Awareness & Reaction'];
export const levels=[[0,'Rookie'],[500,'Contender'],[1500,'Competitor'],[3000,'All-GRIT'],[5000,'Elite']];
export const levelFor=x=>[...levels].reverse().find(([min])=>x>=min)?.[1]||'Rookie';
export function shownRating(a){return Math.min(99,a.baseline+Math.floor(Math.max(0,a.xp-a.baselineXp)/300))}
export function priorities(rows){return rows.length===6?[...rows].sort((a,b)=>shownRating(a)-shownRating(b)||a.name.localeCompare(b.name)).slice(0,2).map(a=>a.name):[]}
export function localWeek(){const d=new Date(), day=d.getDay();d.setDate(d.getDate()-(day+6)%7);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
