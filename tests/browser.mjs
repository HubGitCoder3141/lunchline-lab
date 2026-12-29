import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text()+' '+(m.location().url||''))});
page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
const button=name=>page.getByRole('button',{name,exact:true});
const clock=()=>page.locator('.clock strong').innerText();
const budget=()=>page.locator('.budget strong').innerText();
const canvas=page.locator('.floor:not(.mini)');
const dialog=page.getByRole('dialog');
const clickCell=async(x,y)=>{
  const b=await canvas.boundingBox();
  await page.mouse.click(b.x+b.width*(26+32*(x+.5))/(30*32+52),b.y+b.height*(26+32*(y+.5))/(22*32+52));
};
const load=async name=>{await button('Load').click();await dialog.getByRole('button',{name}).click();await dialog.waitFor({state:'hidden'})};
const fit=async(width,height)=>{
  await page.setViewportSize({width,height});
  for(const selector of ['.floor:not(.mini)','.sim-buttons','.tool-grid','.metrics-grid']){
    const b=await page.locator(selector).boundingBox();
    assert.ok(b&&b.x>=-1&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+' clipped at '+width+'x'+height+' '+JSON.stringify(b));
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
};
try {
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173/');
  await canvas.waitFor();
  await fit(1280,720);await fit(1440,900);
  assert.equal(await budget(),'$3,500');
  const choose=async name=>page.locator('.object').filter({hasText:name}).click();
  await choose('Queue barrier');await clickCell(28,4);assert.equal(await budget(),'$3,450');
  await clickCell(28,4);assert.equal(await budget(),'$3,450','overlap cannot charge twice');
  await button('Select').click();await clickCell(28,4);assert.match(await page.locator('.editor-status').innerText(),/Queue barrier/);
  await button('Move').click();await clickCell(28,5);assert.equal(await budget(),'$3,450');
  await button('Delete').click();await clickCell(28,5);assert.equal(await budget(),'$3,450','PRD: deletion is not a refund');
  await button('Undo').click();await button('Redo').click();
  await choose('Dining table');await button('Rotate').click();await clickCell(28,4);assert.equal(await budget(),'$3,250');
  await load(/The Monday Rush/);assert.equal(await budget(),'$3,500');
  await button('Settings').click();const population=dialog.getByLabel('Student population');
  await population.fill('325');await button('Done').click();
  assert.match(await page.locator('.scenario-info').innerText(),/325/);
  await button('Run simulation').click();
  for(const speed of ['1×','2×','5×','10×']){await button(speed).click();assert.equal(await button(speed).getAttribute('aria-pressed'),'true')}
  for(let i=0;i<4;i++){await button('Heatmap').click();assert.equal(await button('Heatmap').getAttribute('aria-pressed'),String(i%2===0))}
  await page.waitForTimeout(900);await button('Pause').click();const paused=await clock();assert.notEqual(paused,'0:00');await page.waitForTimeout(400);assert.equal(await clock(),paused);
  await button('Resume').click();await button('Restart simulation').click();assert.equal(await clock(),'0:00');assert.equal(await button('Heatmap').getAttribute('aria-pressed'),'false');
  await load(/The Monday Rush/);
  await button('Optimize layout').click();await button('Start optimization').click();await button('Cancel').click();assert.equal(await button('Optimize layout').isEnabled(),true);
  await button('Run to end').click();await dialog.waitFor({timeout:45000});assert.match(await dialog.innerText(),/Completed run/);await button('Save baseline').click();
  const optimize=async(restricted=false)=>{
    await button('Optimize layout').click();
    if(restricted){await dialog.getByLabel('Allow staggered student arrivals').uncheck();await dialog.getByLabel('Allow physical changes within budget').uncheck()}
    await button('Start optimization').click();
    await page.getByRole('heading',{name:'Simulation results'}).waitFor({timeout:120000});
    const rows=await dialog.locator('.results-table').last().locator('tbody tr').allTextContents();
    assert.ok(rows.length>=8);assert.ok(rows.some(v=>v.includes('Students served')));
    console.log(restricted?'Restricted optimization:':'Default optimization:',await dialog.locator('.results-summary').innerText());
  };
  await optimize();
  assert.match(await dialog.innerText(),/Validated recommendation/);
  const costRow=dialog.locator('.results-table').last().getByRole('row').filter({hasText:'Additional cost'});
  const value=await costRow.locator('td').nth(2).innerText();assert.equal(value,'$1,900');
  await button('Apply recommendation').click();assert.equal(await budget(),'$1,600');
  assert.match(await page.locator('.map-footer').innerText(),/4 counters/);
  await button('Run simulation').or(button('Replay')).click();await button('Pause').click();assert.equal(await button('Results').isDisabled(),true,'replay must not show stale recommendation');
  await load(/The Monday Rush/);
  await optimize(true);assert.equal(await dialog.locator('.results-table').last().getByRole('row').filter({hasText:'Additional cost'}).locator('td').nth(2).innerText(),'$0');
  await button('Close dialog').click();
  await load(/Challenges/);await page.getByLabel('Select challenge').selectOption('budget');assert.equal(await budget(),'$0');await choose('Queue barrier');await clickCell(28,4);assert.equal(await budget(),'$0');
  await load(/Blank cafeteria/);assert.equal(await budget(),'$15,000');assert.equal(await button('Run simulation').isDisabled(),true);
  await load(/The Monday Rush/);assert.equal(await clock(),'0:00');assert.equal(await button('Results').isDisabled(),true);assert.equal(await button('10×').getAttribute('aria-pressed'),'true');
  await button('Save').click();await button('Load').click();await dialog.getByRole('heading',{name:'Saved scenarios'}).waitFor();await button('Close dialog').click();
  await button('Help').click();await button('Back to the lab').click();
  await fit(1280,720);await fit(1440,900);
  assert.deepEqual(errors,[]);
  console.log('Browser regression passed: budget, placement, select/move/delete, undo/redo, population, playback, overlays, reset, two optimizations, apply, presets, save, help and both viewports; zero errors.');
} finally {await browser.close()}
