import {it,expect} from 'vitest';
import {makeScenario} from '../src/model';
import {Simulation} from '../src/engine';
it('completes a 500-student stress run',()=>{const t=performance.now();const r=new Simulation({...makeScenario(),students:500}).run();console.log('500 student run (ms):',Math.round(performance.now()-t));expect(r.metrics.arrived).toBe(500);expect(r.metrics.served+r.metrics.unserved).toBe(500)},120000);
