import {it,expect} from 'vitest';
import {makeScenario} from '../src/model';
import {Simulation} from '../src/engine';
import {optimize,rank} from '../src/optimizer';
it('completes default 300-student optimization',()=>{const s=makeScenario();const t=performance.now();const r=optimize(s,18);console.log(JSON.stringify({ms:Math.round(performance.now()-t),baseline:r.baseline.metrics,best:r.best.metrics,changes:r.changes,tested:r.tested,verified:r.verified,validation:r.validation,evaluations:r.evaluations}));expect(rank(r.best.metrics,r.baseline.metrics)).toBeLessThanOrEqual(0)},120000);
it('completes a 500-student stress run',()=>{const t=performance.now();const r=new Simulation({...makeScenario(),students:500}).run();console.log('500 student run (ms):',Math.round(performance.now()-t));expect(r.metrics.arrived).toBe(500);expect(r.metrics.served+r.metrics.unserved).toBe(500)},120000);
