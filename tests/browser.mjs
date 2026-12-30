import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const button=name=>page.getByRole('button',{name,exact:true});
try{
 await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173/');
 await page.locator('.floor').first().waitFor();
 assert.match(await page.locator('h1').innerText(),/Dawson/);
 assert.match(await page.locator('.map-footer').innerText(),/4 counters/);
 await page.screenshot({path:'dawson-desktop.png',fullPage:true});
 for(const width of [1440,390]){
 await page.setViewportSize({width,height:900});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(width===390)await page.screenshot({path:'dawson-phone.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:900});
 await button('Run to end').click();
 await page.getByRole('dialog').waitFor({timeout:120000});
 assert.match(await page.getByRole('dialog').innerText(),/No clear improvement/);
 await page.screenshot({path:'dawson-results.png',fullPage:true});
 await button('Close dialog').click();
 await button('Settings').click();await page.getByLabel('Service time (seconds)').fill('10');await button('Done').click();
 await button('Run to end').click();await page.getByRole('dialog').waitFor({timeout:120000});
 assert.match(await page.getByRole('dialog').innerText(),/Original Dawson/);
 await button('Close dialog').click();await button('Reset Dawson').click();
 assert.equal(await button('Results').isDisabled(),true);assert.deepEqual(errors,[]);
 console.log('Desktop, phone, baseline, edited trial, reset and console passed.');
}finally{await browser.close()}
