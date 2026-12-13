import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
try{
 const p=await b.newPage({viewport:{width:375,height:667}})
 p.setDefaultTimeout(4500)
 p.on('dialog',d=>d.accept())
 const click=name=>p.getByRole('button',{name,exact:true}).first().click()
 const base=process.env.BASE_URL||'http://localhost:3000'
 await p.goto(base)
 await click('Coach');await click('Performance metrics')
 const choose=p.locator('select').nth(1)
 for(const key of ['vertical','broad','swing','thrust','dash40','dash20']){
 await choose.selectOption(key)
 await click('Record result')
 await p.getByLabel(/Result \(/).fill('5')
 await p.getByLabel('Method / equipment').fill('Test')
 await click('Save result')
 await p.getByText('Compared using Test').waitFor()
 }
 await click('Record result')
 await p.getByLabel(/Result \(/).fill('4.8')
 await click('Save result')
 await p.getByText(/Best · 4.8 s/).waitFor()
 await p.goto(new URL('/?athlete',base).href)
 await click('Athlete');await click('Performance metrics')
 await p.getByText('Compared using Test').waitFor()
 assert.equal(await p.getByText('Record result').count(),0)
 console.log('Six metrics and read-only history passed')
}finally{await b.close()}
