import {describe,it,expect} from 'vitest';
import {makeScenario,copy,placementError,validateImport,key,type Scenario} from '../src/model';
import {Navigation,layoutErrors} from '../src/navigation';
import {Simulation,percentile} from '../src/engine';
import {candidates,optimize,rank} from '../src/optimizer';
const small=()=>({...makeScenario(),students:25,minutes:15,eating:5,arrival:'simultaneous' as const,variation:0});
describe('scenario and navigation',()=>{
 it('validates example and rejects overlap',()=>{const s=makeScenario();expect(layoutErrors(s)).toEqual([]);expect(placementError(s,{...s.objects[0],id:'other'})).toContain('overlap');expect(validateImport(s)).toEqual(s);expect(()=>validateImport({...s,students:99999})).toThrow()});
 it('routes around obstacles',()=>{const s=makeScenario(),n=new Navigation(s),path=n.path(0,s.width*5+2)!;expect(path.length).toBeGreaterThan(0);expect(path.every(c=>!n.obstacles.has(c))).toBe(true);for(let i=1;i<path.length;i++)expect(n.distance(path[i-1],path[i])).toBe(1)});
 it('rejects missing exit',()=>{const s=makeScenario();s.objects=s.objects.filter(o=>o.kind!=='exit');expect(layoutErrors(s)).toContain('Add an accessible exit.')});
});
describe('engine',()=>{
 it('is deterministic across identical seed and scenario',()=>{const s=small();expect(new Simulation(s).run()).toEqual(new Simulation(s).run())});
 it('keeps students in valid cells, maintains FIFO and unique reservations',()=>{const sim=new Simulation(small());while(!sim.done){sim.advance(10);expect(sim.agents.filter(a=>a.cell>=0).every(a=>sim.nav.valid(a.cell))).toBe(true);const reserved=sim.seats.filter(s=>s.agent>=0).map(s=>s.agent);expect(new Set(reserved).size).toBe(reserved.length);for(const st of sim.stations){const served=sim.agents.filter(a=>a.station===sim.stations.indexOf(st)&&a.start>=0).sort((a,b)=>a.start-b.start);for(let i=1;i<served.length;i++)expect(served[i].join).toBeGreaterThanOrEqual(served[i-1].join)}}expect(sim.seats.every(s=>s.agent<0)).toBe(true);expect(sim.agents.every(a=>a.served<0||a.served>=a.arrival)).toBe(true)});
 it('accounts for all students at deadline and measures eating opportunities',()=>{const sim=new Simulation(small());const r=sim.run();expect(r.metrics.arrived).toBe(25);expect(r.metrics.served+r.metrics.unserved).toBe(25);expect(r.metrics.served).toBeGreaterThan(0);expect(r.metrics.adequate).toBeLessThanOrEqual(r.metrics.served);expect(r.metrics.measured).toBeGreaterThanOrEqual(r.metrics.served);expect(r.metrics.time).toBe(900);expect(percentile([1,2,3,4,5,6,7,8,9,10],.9)).toBe(9)});
 it('service completion obeys fixed service duration',()=>{const sim=new Simulation({...small(),service:10});sim.run();for(const a of sim.agents.filter(a=>a.served>=0))expect(a.served-a.start).toBe(10)});
});
describe('optimization',()=>{
 it('keeps budget and fixed inputs and returns legal candidates',()=>{const s=small();s.budget=0;for(const c of candidates(s,10)){expect(c.scenario.students).toBe(s.students);expect(c.scenario.minutes).toBe(s.minutes);expect(c.scenario.service).toBe(s.service);expect(c.scenario.spent).toBeLessThanOrEqual(s.budget);expect(layoutErrors(c.scenario)).toEqual([])}});
 it('retains baseline and never ranks final candidate worse',()=>{const s=small();const o=optimize(s,5);expect(rank(o.best.metrics,o.baseline.metrics)).toBeLessThanOrEqual(0);expect(o.seeds).toEqual([s.seed,s.seed+1,s.seed+2]);expect(o.tested).toBeGreaterThan(0)});
});

describe('v3 reliability',()=>{
 it('meters simultaneous arrivals at the doors and counts outside students',()=>{const sim=new Simulation({...small(),students:100});sim.step();expect(sim.metrics().arrived).toBe(100);expect(sim.metrics().entryWaiting).toBeGreaterThan(0);expect(sim.agents.filter(a=>a.cell>=0).length).toBeLessThanOrEqual(sim.entrances.length);sim.run();expect(sim.metrics().entryWaiting).toBeGreaterThanOrEqual(0)});
 it('keeps reserved seats and door cells out of overflow slots',()=>{const sim=new Simulation(small());const protectedCells=new Set([...sim.entrances,...sim.exits,...sim.seats.map(s=>s.cell)]);expect(sim.stations.flatMap(s=>s.overflowCells).every(c=>!protectedCells.has(c))).toBe(true)});
 it('checks each seed and does not certify an unchanged baseline',()=>{const s=small();const o=optimize(s,1,false,false);expect(o.verified).toBe(false);expect(o.changes).toEqual([]);expect(o.validation).toHaveLength(3);expect(o.evaluations).toBe(4);expect(o.validation.every(v=>v.beforeAdequate===v.afterAdequate)).toBe(true)});
 it('honors disabled modifications and validates the unseen seed',()=>{const s={...small(),seed:2147483647};const o=optimize(s,6,false,false);expect(o.seeds).toEqual([2147483647,0,1]);expect(o.best.scenario.objects).toEqual(s.objects);expect(o.best.scenario.arrival).toBe(s.arrival);expect(o.validation.every(v=>v.afterAdequate>=v.beforeAdequate&&v.afterServed>=v.beforeServed)).toBe(true);expect(o.verified).toBe(o.changes.length>0)});
});
