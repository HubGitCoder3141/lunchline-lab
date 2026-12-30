import {it,expect} from 'vitest';
import {makeScenario} from '../src/model';
import {Simulation} from '../src/engine';
import {decodeSetup,setupCode} from '../src/share';
const token=(x:unknown)=>'LLL1-'+btoa(JSON.stringify(x)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
it('shares only numeric layout and editable settings, not names, notes or IDs',()=>{
 const s=makeScenario();s.name='Private name';s.observedNotes='Private notes';s.objects[0].id='private ID';s.service=15;s.window=17;s.arrival='uniform';s.policy='shortest';s.objects[2].service=9;
 const hash=setupCode(s),decoded=decodeSetup(hash)!;
 expect(JSON.parse(atob(hash.slice(5).replace(/-/g,'+').replace(/_/g,'/'))).flat(Infinity).every((x:unknown)=>typeof x==='number')).toBe(true);
 expect(decoded).toMatchObject({name:'Dawson High School',service:15,window:17,arrival:'uniform',policy:'shortest'});
 expect(decoded.objects[2].service).toBe(9);expect(decoded.objects[0].id).not.toBe('private ID');expect(decoded.observedNotes).toBeUndefined();
 expect(setupCode(decoded)).toBe(hash);expect(decodeSetup('  '+hash+'  ')).toEqual(decoded);expect(decodeSetup('https://example.test/#setup='+hash)).toBeNull();
 expect(new Simulation(decoded).run().metrics.avgWait).toBe(new Simulation(s).run().metrics.avgWait);
});
it('rejects malformed, oversized, unknown version, invalid ranges, free text, overlap and inaccessible layouts',()=>{
 const s=makeScenario(),data=JSON.parse(atob(setupCode(s).slice(5).replace(/-/g,'+').replace(/_/g,'/')));
 const bad=[null,[],[...data,{metrics:{served:400}}],[2,...data.slice(1)],[1,999,...data.slice(2)],[1,20,99,...data.slice(3)],[1,20,5,99,...data.slice(4)],[1,20,5,0,0,[[0,0,0,0,'text']]],[1,20,5,0,0,[[0,0,0,0]]],[...data.slice(0,5),[...data[5],data[5][0]]]];
 for(const item of bad)expect(decodeSetup(token(item))).toBeNull();
 for(const hash of ['','LLL1-!!!','LLL1-'+ 'a'.repeat(24001)])expect(decodeSetup(hash)).toBeNull();
});
