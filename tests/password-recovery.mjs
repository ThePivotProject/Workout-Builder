import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium',args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:375,height:800}});
const requests=[];
const user={id:'00000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'coach@example.org'};
await context.route('**/auth/v1/**',async route=>{
 const req=route.request(), u=new URL(req.url());requests.push({path:u.pathname,query:u.search,method:req.method(),body:req.postDataJSON()});
 if(u.pathname.endsWith('/recover')) return route.fulfill({json:{}});
 if(u.pathname.endsWith('/token')) return route.fulfill({json:{access_token:'test-token',refresh_token:'refresh-token',token_type:'bearer',expires_in:3600,user}});
 if(u.pathname.endsWith('/user')) return route.fulfill({json:user});
 if(u.pathname.endsWith('/logout')) return route.fulfill({status:204,body:''});
 return route.fulfill({status:404,json:{message:'unexpected'}});
});
await context.route('**/rest/v1/rpc/**',route=>route.fulfill({json:[]}));
try {
 const base=process.env.BASE_URL || 'http://127.0.0.1:4174/';
 const p=await context.newPage();p.setDefaultTimeout(9000);
 await p.goto(base+'?account');await p.getByRole('button',{name:'Forgot password?'}).click();
 await p.getByLabel('Email',{exact:true}).fill('coach@example.org');await p.getByRole('button',{name:'Send reset link'}).click();
 await p.getByText(/If an account exists/).waitFor();
 const recovery=requests.find(r=>r.path.endsWith('/recover'));assert.ok(recovery);assert.ok(recovery.query.includes('redirect_to='));assert.ok(recovery.body.code_challenge);assert.equal(recovery.body.email,'coach@example.org');
 const tab=await context.newPage();tab.setDefaultTimeout(9000);await tab.goto(base+'?account&code=mock-code');
 await tab.getByRole('heading',{name:'Choose a new password'}).waitFor();
 await tab.getByLabel('New password',{exact:true}).fill('a long test password');await tab.getByLabel('Confirm new password').fill('a different password');await tab.getByRole('button',{name:'Save new password'}).click();await tab.getByText('Passwords do not match.').waitFor();
 await tab.getByLabel('Confirm new password').fill('a long test password');await tab.getByRole('button',{name:'Save new password'}).click();await tab.getByText(/Password updated\. You can now sign in/).waitFor();
 assert.ok(requests.some(r=>r.path.endsWith('/user') && r.method==='PUT' && r.body.password==='a long test password'));assert.ok(requests.some(r=>r.path.endsWith('/logout')));
 const direct=await context.newPage();await direct.goto(base+'?coach');await direct.getByRole('button',{name:'Forgot password?'}).click();await direct.getByRole('heading',{name:'Reset your password'}).waitFor();
 await direct.evaluate(()=>sessionStorage.setItem('grit-password-recovery','pending'));await direct.goto(base+'?account&error=access_denied');await direct.getByRole('heading',{name:'Reset link unavailable'}).waitFor();
 console.log('Password recovery request, callback, confirmation, sign-out and expired-link checks passed');
} finally {await browser.close()}
