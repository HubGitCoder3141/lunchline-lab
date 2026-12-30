import {it,expect} from 'vitest';
import {makeScenario} from '../src/model';
import {Simulation} from '../src/engine';
import {decodeSetup,setupHash,setupUrl} from '../src/share';
const token=(x:unknown)=>'#setup='+btoa(JSON.stringify(x)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
it('shares only numeric layout and editable settings, not names, notes or IDs',()=>{
 const s=makeScenario();s.name='Private name';s.observedNotes='Private notes';s.objects[0].id='private ID';s.service=15;s.window=17;s.arrival='uniform';s.policy='shortest';s.objects[2].service=9;
 const hash=setupHash(s),decoded=decodeSetup(hash)!;
 expect(JSON.parse(atob(hash.slice(7).replace(/-/g,'+').replace(/_/g,'/'))).flat(Infinity).every((x:unknown)=>typeof x==='number')).toBe(true);
 expect(decoded).toMatchObject({name:'Dawson High School',service:15,window:17,arrival:'uniform',policy:'shortest'});
 expect(decoded.objects[2].service).toBe(9);expect(decoded.objects[0].id).not.toBe('private ID');expect(decoded.observedNotes).toBeUndefined();
 expect(setupHash(decoded)).toBe(hash);expect(new URL(setupUrl(s,'https://example.test/?tracking=1#old')).search).toBe('');
 expect(new Simulation(decoded).run().metrics.avgWait).toBe(new Simulation(s).run().metrics.avgWait);
});
it('rejects malformed, oversized, unknown version, invalid ranges, free text, overlap and inaccessible layouts',()=>{
 const s=makeScenario(),data=JSON.parse(atob(setupHash(s).slice(7).replace(/-/g,'+').replace(/_/g,'/')));
 const bad=[null,[],[2,...data.slice(1)],[1,999,...data.slice(2)],[1,20,99,...data.slice(3)],[1,20,5,99,...data.slice(4)],[1,20,5,0,0,[[0,0,0,0,'text']]],[1,20,5,0,0,[[0,0,0,0]]],[...data.slice(0,5),[...data[5],data[5][0]]]];
 for(const item of bad)expect(decodeSetup(token(item))).toBeNull();
 for(const hash of ['','#setup=!!!','#setup='+ 'a'.repeat(24001)])expect(decodeSetup(hash)).toBeNull();
});
