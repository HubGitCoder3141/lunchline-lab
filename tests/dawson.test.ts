import {it,expect} from 'vitest';
import {makeScenario} from '../src/model';
import {compare} from '../src/experiment';
import {Simulation} from '../src/engine';
it('Dawson defaults and all four lines operate across five seeds',()=>{
 const s=makeScenario();expect(s).toMatchObject({students:400,minutes:60,service:20,window:5,policy:'fastest'});
 for(let seed=42;seed<=46;seed++){
 const sim=new Simulation({...s,seed});const {metrics:m}=sim.run();
 console.log('DAWSON',JSON.stringify({seed,served:m.served,wait:m.avgWait,adequate:m.adequate,seats:m.seats,neverSeated:m.served-m.eatingStarted,lineServed:m.stations.map(st=>st.served),seatWaiters:sim.agents.filter(a=>a.seatWait>0).length}));
 expect(m.stations).toHaveLength(4);expect(m.stations.every(st=>st.served>0)).toBe(true);
 }
},120000);
it('identical Dawson runs never claim improvement; paired seeds match',()=>{
 const e=compare(makeScenario());expect(e.verdict).toBe('No clear improvement');expect(e.trials.every(t=>t.before===t.after)).toBe(true);expect(e.trials.map(t=>t.seed)).toEqual([42,43,44,45,46]);
},120000);
