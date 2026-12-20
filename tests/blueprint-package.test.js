import test from 'node:test';
import assert from 'node:assert/strict';
import {blueprintPackage} from '../src/blueprint-package.js';
test('Blueprint package includes mindset, actual training and safe personalized copy',()=>{
 const html=blueprintPackage({profile:{name:'<Athlete>'},blueprint:{coach_overview_note:'Work & grow',mindset_tempo_cues:['Calm & ready'],outside_3day_plan_json:[[{id:'push-up',dose:'2 × 6',day_title:'Upper body',duration_minutes:45}],[],[]]},metrics:[],progress:null});
 assert.match(html,/Confidence in yourself and how you move/);assert.match(html,/Listen\. Learn\. Train\. Perform with your heart/);assert.match(html,/3–4 days each week/);assert.match(html,/Upper body/);assert.match(html,/45 minutes/);assert.match(html,/&lt;Athlete&gt;/);assert.doesNotMatch(html,/<Athlete>/);
 const fallback=blueprintPackage({blueprint:null});assert.match(fallback,/Lower-Body Force/);assert.match(fallback,/Confidence in yourself/);
});
