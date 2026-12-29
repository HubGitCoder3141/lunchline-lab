import {describe,it,expect} from 'vitest';
import {makeScenario,copy,placementError,validateImport,key,type Scenario} from '../src/model';
import {Navigation,layoutErrors,layoutSeats} from '../src/navigation';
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

describe('integrity regressions',()=>{
 it('rejects invalid identical navigation endpoints',()=>{const n=new Navigation(makeScenario());expect(n.path(-1,-1)).toBeNull();expect(n.path(0,0)).toEqual([])});
 it('rejects imported budgets that omit the cost of newly built objects',()=>{const s=makeScenario();s.objects.push({id:'new-wall',kind:'wall',x:28,y:4,rotation:0,existing:false});expect(()=>validateImport(s)).toThrow(/spending|budget/i);s.spent=25;expect(validateImport(s).spent).toBe(25)});
 it('rejects invalid observed data',()=>{expect(()=>validateImport({...makeScenario('real'),observedWait:-10})).toThrow();expect(()=>validateImport({...makeScenario('real'),observedNotes:17})).toThrow()});
 it('rejects a disconnected entrance instead of stranding its students',()=>{const s=makeScenario();s.objects.push({id:'isolated-door',kind:'entrance',x:28,y:0,rotation:0,existing:true},...[[27,0],[28,1],[29,1]].map(([x,y],i)=>({id:'isolation-'+i,kind:'wall' as const,x,y,rotation:0 as const,existing:true})));expect(layoutErrors(s).some(e=>/entrance/i.test(e))).toBe(true)});
 it('keeps optimizer generated IDs unique after moving an earlier recommendation',()=>{const s=small();s.objects.push({id:'optimized-counter-22-4',kind:'station',x:24,y:5,rotation:0,existing:false});s.spent=1500;for(const c of candidates(s,30)){expect(new Set(c.scenario.objects.map(o=>o.id)).size).toBe(c.scenario.objects.length);expect(()=>validateImport(c.scenario)).not.toThrow()}});
});

describe('shared capacity and evidence',()=>{
 it('allocates only distinct, accessible seats away from doors and queue lanes',()=>{const s=makeScenario(),sim=new Simulation(s),seats=layoutSeats(s);expect(seats).toEqual(sim.seats);const excluded=new Set([...sim.entrances,...sim.exits,...sim.stations.flatMap(st=>st.cells)]);expect(seats.every(q=>!excluded.has(q.cell))).toBe(true);expect(new Set(seats.map(q=>q.cell)).size).toBe(seats.length);expect(sim.metrics().seats).toBe(seats.length)});
 it('reports fewer actual seats when tables are obstructed',()=>{const s=makeScenario();s.objects.push(...[[2,7],[3,7],[2,9],[3,9],[1,8]].map(([x,y],i)=>({id:'obstacle-'+i,kind:'wall' as const,x,y,rotation:0 as const,existing:true})));expect(layoutErrors(s)).toEqual([]);const sim=new Simulation(s);expect(sim.metrics().seats).toBeLessThan(s.objects.filter(o=>o.kind==='table').length*4);expect(layoutSeats(s).length).toBe(sim.metrics().seats)});
});
