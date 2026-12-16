import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(10000);
  let remote = null, saved = null;
  await page.route('**/auth/v1/**', (route) => route.fulfill({ json: { access_token: 'fixture', refresh_token: 'refresh', token_type: 'bearer', expires_in: 3600, user: { id: 'coach' } } }));
  await page.route('**/rest/v1/rpc/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const args = route.request().postDataJSON();
    let result = [];
    if (path.endsWith('grit_coach')) result = { people: [], plans: [], assignments: [], reports: [], metrics: [], notes: [], appointments: [] };
    if (path.endsWith('grit_watch')) {
      if (args.op === 'activate') remote = { event: args.event, phase: 'ready', started: null, stopped: null };
      if (args.op === 'close') remote = null;
      result = remote;
    }
    if (path.endsWith('grit_run_save')) { saved = args; result = []; }
    return route.fulfill({ json: result });
  });
  const base = process.env.BASE_URL || 'http://127.0.0.1:3110';
  await page.goto(base + '/');
  await page.getByLabel('Email', { exact: true }).fill('coach@example.org');
  await page.getByLabel('Password', { exact: true }).fill('password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).last().click();
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Launch Live Gym TV').click();
  await page.getByLabel('Adult / Guest').check();
  await button('Generate 30-minute workout').click();
  await button('Trigger Grit Run Now').click();
  await button('Connect Apple Watch').click();
  await page.getByText('Apple Watch ready').waitFor();
  const started = new Date();
  remote = { ...remote, phase: 'timing', started: started.toISOString() };
  await button('Stop run').waitFor();
  remote = { ...remote, phase: 'result', stopped: new Date(started.getTime() + 12340).toISOString(), elapsed_cs: 1234 };
  await page.getByText('Time Saved!', { exact: true }).waitFor();
  assert.equal(saved.cs, 1234);
  assert.equal(saved.attempt, remote.event);
  await button('Resume workout').click();
  console.log('Watch start and stop update the gym timer and upload the measured result');
} finally { await browser.close(); }
