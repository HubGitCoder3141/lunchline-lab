import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage',...(process.env.CHROMIUM_ARGS||'').split(' ').filter(Boolean)]});
const page=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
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
  for(const selector of ['.floor:not(.mini)','.sim-buttons','.map-footer','.tool-grid','.metrics-grid']){
    const b=await page.locator(selector).boundingBox();
    assert.ok(b&&b.x>=-1&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,selector+' clipped at '+width+'x'+height+' '+JSON.stringify(b));
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const dimension=await page.locator('.center').boundingBox();console.log('Viewport '+width+'x'+height+', center '+Math.round(dimension.width)+'px, controls visible.');
};
try {
  await page.goto(process.env.BASE_URL||'http://127.0.0.1:5173/');
  await canvas.waitFor();
  assert.match(await page.locator('.scenario-bar').innerText(),/Get all 300 students fed with time to eat/);
  for(const step of ['Run lunch','Fix the lines','Compare'])assert.ok(await button(step).isVisible());
  assert.equal(await page.locator('.metrics-grid .metric').count(),3);
  assert.equal(await page.getByLabel('View').count(),0);
  assert.equal(await button('Settings').count(),0);
  assert.equal(await page.locator('.build-panel').count(),0);
  await button('Advanced').click();
  await fit(1280,720);await fit(1440,900);
  assert.equal(await budget(),'$3,500');
  const layout=await canvas.evaluate(c=>c.toDataURL());await page.getByLabel('View').selectOption('seats');assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),layout,'seat locations render before playback');await page.getByLabel('View').selectOption('none');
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
  for(let i=0;i<4;i++){const v=i%2===0?'heat':'none';await page.getByLabel('View').selectOption(v);assert.equal(await page.getByLabel('View').inputValue(),v)}
  for(const overlay of ['queue','traffic','seats','none'])await page.getByLabel('View').selectOption(overlay);await page.waitForTimeout(900);await fit(1280,720);await button('Pause').click();const paused=await clock();assert.notEqual(paused,'0:00');await page.waitForTimeout(400);assert.equal(await clock(),paused);
  await button('Resume').click();await button('Restart simulation').click();assert.equal(await clock(),'0:00');assert.equal(await page.getByLabel('View').inputValue(),'none');
  await load(/The Monday Rush/);
  await button('Fix the lines').click();await button('Start optimization').click();await button('Cancel').click();assert.equal(await button('Fix the lines').isEnabled(),true);
  await button('Run lunch').click();await dialog.waitFor({timeout:45000});assert.match(await dialog.innerText(),/Completed run/);const baselineRows=await dialog.locator('.results-table tbody tr').allTextContents();const csvPromise=page.waitForEvent('download');await button('Export CSV').click();const csv=await readFile(await(await csvPromise).path(),'utf8');assert.match(csv,/seed,42/);assert.match(csv,/population,300/);assert.match(csv,/served,\d+/);await button('Save baseline').click();
  const optimize=async(restricted=false)=>{
    await button('Fix the lines').click();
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
  const value=await costRow.locator('td').nth(2).innerText();const spent=Number(value.replace(/[^0-9]/g,''));assert.ok(spent>=0&&spent<=3500);const servedRow=dialog.locator('.results-table').last().getByRole('row').filter({hasText:'Students served'});const servedBefore=await servedRow.locator('td').nth(1).innerText();assert.ok(baselineRows.some(row=>row.includes('Students served')&&row.includes(servedBefore)));await dialog.getByText('Validation across three seeds').click();assert.equal(await dialog.locator('details').filter({hasText:'Validation across three seeds'}).last().locator('tbody tr').count(),3);await button('Apply recommendation').click();assert.equal(await budget(),'$'+(3500-spent).toLocaleString('en-US'));assert.match(await page.locator('.map-footer').innerText(),/\d+ counters \/ \d+ usable seats/);await fit(1280,720);
  await button('Run simulation').or(button('Replay')).click();await button('Pause').click();assert.equal(await button('Compare').isDisabled(),true,'replay must not show stale recommendation');
  await load(/The Monday Rush/);
  await optimize(true);assert.equal(await dialog.locator('.results-table').last().getByRole('row').filter({hasText:'Additional cost'}).locator('td').nth(2).innerText(),'$0');
  await button('Close dialog').click();await page.getByLabel('View').selectOption('none');const finalLayout=await canvas.evaluate(c=>c.toDataURL());await page.getByLabel('View').selectOption('seats');assert.notEqual(await canvas.evaluate(c=>c.toDataURL()),finalLayout,'seat locations render after worker completion');
  await load(/Challenges/);await page.getByLabel('Select challenge').selectOption('budget');assert.equal(await budget(),'$0');await button('Settings').click();assert.equal(await dialog.getByLabel('Improvement budget (USD)').isDisabled(),true);assert.equal(await dialog.getByLabel('Student population').isDisabled(),true);await button('Done').click();await choose('Queue barrier');await clickCell(28,4);assert.equal(await budget(),'$0');
  await load(/Blank cafeteria/);assert.equal(await budget(),'$15,000');assert.equal(await button('Run simulation').isDisabled(),true);
  await load(/The Monday Rush/);assert.equal(await clock(),'0:00');assert.equal(await button('Compare').isDisabled(),true);assert.equal(await button('10×').getAttribute('aria-pressed'),'true');
  await button('Settings').click();await dialog.getByLabel('Scenario name').fill('Regression scenario');await button('Done').click();await button('Save').click();await button('Load').click();await dialog.getByRole('heading',{name:'Saved scenarios'}).waitFor();
  const jsonPromise=page.waitForEvent('download');await button('Export JSON').click();const json=await readFile(await(await jsonPromise).path(),'utf8');assert.equal(JSON.parse(json).name,'Regression scenario');
  await dialog.locator('input[type=file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"version":0}')});await page.getByText('Scenario values or version are invalid.').waitFor();
  await dialog.locator('input[type=file]').setInputFiles({name:'scenario.json',mimeType:'application/json',buffer:Buffer.from(json)});await dialog.waitFor({state:'hidden'});
  await button('Load').click();await button('Delete Regression scenario').click();assert.equal(await dialog.getByText('No saved scenarios on this device.').isVisible(),true);await button('Close dialog').click();
  await button('Load').click();await dialog.getByRole('button',{name:'Model your school'}).click();await button('Set up school model').click();await dialog.getByLabel('Grid width (cells)').fill('31');await dialog.getByLabel('Grid height (cells)').fill('23');await dialog.getByLabel('Observed wait (minutes, optional)').fill('9');await dialog.getByLabel('Which inputs are measured versus estimated?').fill('Synthetic test');await button('Done').click();assert.match(await page.locator('.scenario-bar h1').innerText(),/My school cafeteria/);await load(/The Monday Rush/);
  await button('Help').click();await button('Back to the lab').click();
  await fit(1280,720);await fit(1440,900);
  assert.deepEqual(errors,[]);
  console.log('Browser regression passed: budget, placement, select/move/delete, undo/redo, population, playback, overlays, reset, two optimizations, apply, presets, save, help and both viewports; zero errors.');
} finally {await browser.close()}
