import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageRules, drills, makeSession, pillars } from '../src/turf-data.js';
test('turf library covers each pillar and includes coaching and visual metadata', () => {
  assert.equal(drills.length, 18);
  for (const [id] of pillars) assert.ok(drills.filter(d => d.pillar === id).length >= 3);
  for (const d of drills) for (const key of ['setup','action','finish','swap','image_prompt']) assert.ok(d[key], `${d.id}: ${key}`);
});
test('generated sessions respect age limits including warm-up at every duration and week', () => {
  for (const age of Object.keys(ageRules)) for (const duration of [30,45,60]) for (const weeks of [1,2,3,4,5,6]) for (let week=1; week<=weeks; week++) {
    const s=makeSession({sport:'Football & Soccer',age,duration,weeks,week});
    assert.ok(s.seconds <= duration*60);
    assert.ok(s.yards <= s.limits.yards);
    assert.ok(s.contacts <= s.limits.contacts);
    assert.ok(s.drills.every(d => d.rest >= s.limits.rest));
    assert.equal(s.yards,20+s.drills.reduce((n,d)=>n+d.sets*d.reps*d.distance,0));
    assert.equal(s.contacts,10+s.drills.reduce((n,d)=>n+d.sets*d.reps*d.contacts,0));
  }
});

test('demo plan creates dated warm-up-first sessions with retained notes', async () => {
  const { makeTurfPlan } = await import('../src/turf-plan.js');
  const p = makeTurfPlan({sport:'Softball & Baseball',age:'13–15',goal:'First-step acceleration',duration:30,weeks:3,focus:'Stay low',startDate:'2026-12-21'});
  assert.deepEqual(p.sessions.map(s=>s.date),['2026-12-21','2026-12-28','2027-01-04']);
  assert.ok(p.sessions.every(s=>s.items[0].id==='turf-ramp' && s.note==='Stay low'));
});
