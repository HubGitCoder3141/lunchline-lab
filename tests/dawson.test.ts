import {it,expect} from 'vitest';
import {DEFAULT,SEEDS,simulate,compare,queueMath,HORIZON,EAT} from '../src/dawson';
it('hand calculation of arrival/service load',()=>{const q=queueMath(DEFAULT);expect(q.lambda).toBe(80);expect(q.mu).toBe(3);expect(q.capacity).toBe(12);expect(q.load).toBeCloseTo(80/12);expect(queueMath({...DEFAULT,split:50,peak:10}).lambda).toBe(20)});
it('deterministic and unchanged paired baseline',()=>{expect(simulate(DEFAULT,42)).toEqual(simulate(DEFAULT,42));const r=compare(DEFAULT);expect(r.metrics.every(m=>!m.clear&&m.delta===0)).toBe(true)});
for(const buyers of [200,400,600])for(const service of [10,20,30])for(const peak of [5,10])it('matrix '+buyers+'/'+service+'/'+peak,()=>{
 const c={...DEFAULT,buyers,service,peak};for(const seed of SEEDS){const r=simulate(c,seed);
 expect(r.people).toHaveLength(buyers);expect(new Set(r.people.map(p=>p.id)).size).toBe(buyers);
 expect(r.served).toBe(r.people.filter(p=>p.finish<=HORIZON).length);expect(r.adequate).toBe(r.people.filter(p=>p.seat+EAT<=HORIZON).length);
 expect(r.adequate).toBeLessThanOrEqual(r.served);expect(r.served).toBeLessThanOrEqual(buyers);
 for(let i=0;i<c.lines;i++){const ps=r.people.filter(p=>p.line===i);let free=0;for(const p of ps){expect(p.start).toBeCloseTo(Math.max(p.join,free));expect(p.finish-p.start).toBeCloseTo(p.service);expect(p.join).toBeGreaterThanOrEqual(p.arrival);expect(p.service).toBeGreaterThanOrEqual(service*.75);free=p.finish}}
 const measured=r.people.filter(p=>p.start<=HORIZON);expect(r.wait).toBeCloseTo(measured.reduce((s,p)=>s+p.start-p.join,0)/Math.max(1,measured.length));
 }});
it('all controls affect modeled outcomes or timelines',()=>{const baseline=simulate(DEFAULT,42);for(const c of [{...DEFAULT,lines:2},{...DEFAULT,split:50},{...DEFAULT,peak:10},{...DEFAULT,layout:'spread' as const},{...DEFAULT,outside:false},{...DEFAULT,service:10}])expect(simulate(c,42)).not.toEqual(baseline)});
it('B wave arrives in second half, not a separate hour',()=>{expect(simulate({...DEFAULT,split:0},42).people.every(p=>p.arrival>=1800&&p.arrival<2100)).toBe(true)});
