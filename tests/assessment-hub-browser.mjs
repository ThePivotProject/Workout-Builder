import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try {
 const page=await browser.newPage({viewport:{width:390,height:844}}), errors=[];
 page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.BASE_URL||'http://127.0.0.1:4173/')+'?demo');
 await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Turf & Assessments',exact:true}).click();
 assert.equal(await page.locator('.ah-launch-links a').count(),3);assert.equal(await page.getByRole('button',{name:'Open app metrics'}).count(),0);await page.locator('.ah-top select').selectOption({label:'Demo athlete'});await page.getByRole('button',{name:'Start 7 tests'}).click();
 assert.equal(await page.locator('.assessment-hub').evaluate(el=>Math.round(el.getBoundingClientRect().height)),844);
 await page.getByLabel('Age at assessment').fill('14');await page.getByRole('button',{name:'🎥 Record live video'}).click();await page.waitForTimeout(1200);await page.getByRole('button',{name:'Stop recording'}).click();await page.getByRole('button',{name:'Remove clip'}).waitFor();
 const values=[[4.52,4.52],[60,60],[100,93,4.2],[8],[1.70],[4.2],[6.2,0]];
 for(let i=0;i<7;i++){const fields=await page.locator('.ah-content input[type=number]').all();for(let j=0;j<fields.length;j++)await fields[j].fill(String(values[i][j]));if(i<6)await page.getByRole('button',{name:'Next test →'}).click()}
 await page.getByRole('button',{name:'Complete & save'}).click();await page.getByText('Speed 85 (baseline)',{exact:false}).waitFor();
 await page.reload();await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('button',{name:'Turf & Assessments',exact:true}).click();await page.locator('.ah-top select').selectOption({label:'Demo athlete'});await page.getByText('Recent saved assessments',{exact:false}).click();await page.locator('summary').filter({hasText:'GRIT on Turf 7-Test'}).click();await page.getByRole('button',{name:'View',exact:true}).click();await page.locator('video[controls]').waitFor();await page.getByRole('button',{name:'Delete video'}).click();await page.getByRole('button',{name:'View',exact:true}).waitFor({state:'detached'});
 await page.getByRole('button',{name:'Review assessment plan & ratings'}).click();await page.getByText('Assessment draft ready. Review all notes and exercises before publishing.').waitFor();await page.getByRole('button',{name:'How GRIT levels and ratings work'}).click();await page.getByText('View 0–99 Scoring Standards').click();assert.equal(await page.locator('.standards-scroll tbody tr').count(),45);
 await page.getByRole('dialog',{name:'How GRIT levels and ratings work'}).getByRole('button',{name:'Close'}).click();await page.getByRole('button',{name:'Review day 1 as a single workout'}).click();await page.getByText('Review the athlete, readiness, and every exercise before assigning.').waitFor();
 assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);console.log('Assessment ratings, retained video, draft, single workout and standards passed mobile browser checks.');
} finally {await browser.close()}
