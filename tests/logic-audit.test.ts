import {describe,it,expect} from 'vitest';
import {Simulation,DT,percentile,rng,diagnose,occupiedOverflowSlots} from '../src/engine';
import {makeScenario,copy,validateImport,comparisonFair,purchaseError,placementError,key,type Scenario,type ObjectItem} from '../src/model';
import {Navigation,layoutErrors,layoutSeats} from '../src/navigation';
import {candidates,optimize,rank} from '../src/optimizer';

const item=(id:string,kind:ObjectItem['kind'],x:number,y:number,rotation:ObjectItem['rotation']=0):ObjectItem=>({id,kind,x,y,rotation,existing:true});
const tiny=(students=1):Scenario=>({...makeScenario(),name:'Hand audit',width:12,height:10,students,minutes:15,service:5,variation:0,arrival:'simultaneous',window:0,eating:5,budget:3500,objects:[
 item('entrance','entrance',0,3),item('counter','station',2,2),item('table','table',6,3),item('exit','exit',10,9)
]});
const fixedWalk=(sim:Simulation)=>sim.agents.forEach(a=>{a.speed=2});
const close=(a:number,b:number)=>expect(a).toBeCloseTo(b,8);

describe('hand-calculated timelines (expectations written before execution)',()=>{
 it('one student: 3 steps to counter, 5s service, 4 steps to seat, 300s eating, 11 steps to exit',()=>{
  const sim=new Simulation(tiny());fixedWalk(sim);const r=sim.run(),a=sim.agents[0];
  // t=.5 admission/join, reaches front at 1.5, starts 2, serves 7, sits 8.5,
  // leaves at 308.5, exits at 313.5. No reservation delay.
  expect([a.admitted,a.join,a.start,a.served,a.eatStart,a.eatEnd,a.distance]).toEqual([.5,.5,2,7,8.5,308.5,18]);
  expect(a.state).toBe('exited');expect(a.cell).toBe(-1);
  expect(r.metrics).toMatchObject({arrived:1,served:1,unserved:0,measured:1,avgWait:1.5,p90:1.5,studentWait:1.5,entryWait:.5,adequate:1,completedEating:1,seatWait:0,seats:4,servicePct:100,adequatePct:100,walking:18});
  close(r.metrics.seatUtil,300/(4*900));close(r.metrics.stations[0].util,5/900);
  expect(r.traffic.reduce((a,b)=>a+b,0)).toBe(18);expect(r.heat.reduce((a,b)=>a+b,0)).toBe(313);
 });
 it('two simultaneous students: FIFO starts at 2 and 7.5, waits 1.5 and 7',()=>{
  const sim=new Simulation(tiny(2));fixedWalk(sim);const r=sim.run();
  expect(sim.agents.map(a=>[a.join,a.start,a.served])).toEqual([[.5,2,7],[.5,7.5,12.5]]);
  expect(r.metrics).toMatchObject({arrived:2,served:2,unserved:0,measured:2,avgWait:4.25,p90:7,entryWait:1,studentWait:8.5,completedEating:2,servicePct:100});
  close(r.metrics.stations[0].util,10/900);close(r.metrics.seatUtil,600/(4*900));
 });
 it('A* shortest route goes around a wall, not through it',()=>{
  const s=tiny();s.objects.push(item('wall','wall',4,5));const n=new Navigation(s),p=n.path(5*12+3,5*12+5);
  expect(p?.length).toBe(4);expect(p).not.toContain(5*12+4);
  expect(n.path(5*12+4,5*12+5)).toBeNull();expect(percentile([1,3,5,7],.9)).toBe(7);
 });
});

describe('observed logic defects',()=>{
 it('zero student statistics are finite and zero rather than NaN',()=>{
  const r=new Simulation(tiny(0)).run();
  expect(r.metrics).toMatchObject({arrived:0,served:0,unserved:0,adequatePct:0,servicePct:0,seatUtil:0});
  expect(Object.values(r.metrics).filter(v=>typeof v==='number').every(Number.isFinite)).toBe(true);
 });
 it('rejects malformed simulation inputs at the engine boundary, including fractional/negative population and overlap',()=>{
  for(const s of [{...tiny(),students:-1},{...tiny(),students:1.5},{...tiny(),service:NaN},{...tiny(),minutes:Infinity},{...tiny(),budget:-1},{...tiny(),objects:[...tiny().objects,item('overlap','wall',2,2)]}])expect(()=>new Simulation(s)).toThrow();
 });
 it('owns a snapshot: changing source counter service cannot change an in-flight run',()=>{
  const s=tiny();s.objects[1].service=5;const sim=new Simulation(s);fixedWalk(sim);s.objects[1].service=60;sim.run();
  expect(sim.agents[0].served-sim.agents[0].start).toBe(5);
  expect(sim.result().scenario.objects[1].service).toBe(5);
 });
 it('does not count reserved-but-walking students as seated',()=>{
  const sim=new Simulation(tiny());fixedWalk(sim);sim.advance(14); // t=7: meal received, reservation made, still walking
  expect(sim.agents[0].state).toBe('toSeat');expect(sim.metrics().seated).toBe(0);
 });
 it('counts overflow when the active server occupies the only designated slot',()=>{
  const s=tiny(2);s.objects.push(item('wall','wall',3,4));const sim=new Simulation(s);fixedWalk(sim);sim.agents[1].arrival=3;
  sim.advance(6); // first starts at 2; second joins at 3, one service slot occupied.
  expect(sim.stations[0].cells).toHaveLength(1);expect(sim.stations[0].overflow).toBe(1);
 });
 it('allocates distinct queue cells away from doors even for intersecting lanes',()=>{
  const s=tiny();s.objects[0]=item('entrance','entrance',2,3);s.objects.push(item('counter2','station',8,5,90));
  expect(layoutErrors(s)).toEqual([]);const sim=new Simulation(s),slots=sim.stations.flatMap(st=>st.cells);
  expect(new Set(slots).size).toBe(slots.length);
  expect(slots.every(c=>!sim.entrances.includes(c)&&!sim.exits.includes(c))).toBe(true);
 });
 it('does not overcount heat during a fractional final tick',()=>{
  const s=tiny(1);s.minutes=15.001;const sim=new Simulation(s);sim.agents[0].speed=.00001;sim.run();
  // admitted at .5, occupancy covers the whole 900.06s horizon in the discrete model
  close(sim.heat.reduce((a,b)=>a+b,0),900.06);
 });
 it('considers an affordable single table in a seat-constrained layout',()=>{
  const s=tiny(25);s.budget=200;
  expect(candidates(s,30,false,true).some(c=>c.scenario.objects.filter(o=>o.kind==='table').length===2&&c.scenario.spent===200)).toBe(true);
 });
});

describe('stress and independent invariants at every tick',()=>{
 function checkedRun(s:Scenario){
  const sim=new Simulation(s);const prior=sim.agents.map(a=>a.cell),heat=Array(s.width*s.height).fill(0),traffic=Array(s.width*s.height).fill(0);
  let last=0,maxSeat=0;
  while(!sim.done){
   const previousRoute=sim.agents.map(a=>a.state==="leaving"?a.path[0]:undefined);
   sim.step();const dt=sim.time-last;last=sim.time;
   const ids=new Set<number>(),seated=new Set<number>(),reservations=new Set<number>(),queued=new Set<number>();let admitted=0,exited=0,inside=0,outside=0,pending=0,served=0,unserved=0,waits:number[]=[];
   for(const seat of sim.seats){if(seat.agent<0)continue;if(reservations.has(seat.agent))throw Error('double reservation');reservations.add(seat.agent);if(sim.agents[seat.agent]?.state!=='toSeat'&&sim.agents[seat.agent]?.state!=='eating')throw Error('invalid reservation owner');}
   for(const st of sim.stations){for(const id of [...st.queue,...(st.active>=0?[st.active]:[])]){if(queued.has(id))throw Error('duplicate queue membership');queued.add(id)}}
   for(const a of sim.agents){
    if(ids.has(a.id))throw Error('duplicate student ID');ids.add(a.id);
    if(a.admitted>=0)admitted++;if(a.state==='exited')exited++;if(a.arrival>sim.time)pending++;else if(a.admitted<0)outside++;
    if(a.cell>=0){inside++;if(!sim.nav.valid(a.cell))throw Error('wall or out of bounds');heat[a.cell]+=dt;if(prior[a.id]>=0&&prior[a.id]!==a.cell){if(sim.nav.distance(prior[a.id],a.cell)!==1)throw Error('nonadjacent move');traffic[a.cell]++}}
    else if(a.admitted>=0&&a.state!=='exited')throw Error('admitted student lost');
    // A student may enter or exit on the same tick as a move; reconcile terminal traffic using prev/movedAt.
    if(a.movedAt===sim.time&&a.cell<0&&a.prev>=0){const dest=previousRoute[a.id]??a.target;if(!sim.exits.includes(dest)||sim.nav.distance(a.prev,dest)!==1)throw Error('incorrect exit step');traffic[dest]++}
    prior[a.id]=a.cell;
    if(a.served>=0)served++;else if(a.arrival<=sim.time)unserved++;
    if(a.start>=0){if(a.start<a.join||a.join<a.arrival)throw Error('negative wait');waits.push(a.start-a.join)}
    if(a.admitted>=0&&a.admitted<a.arrival||a.served>=0&&a.served<a.start||a.seatWait<0||a.blocked<0)throw Error('negative timestamps');
    if(a.state==='eating'&&a.seat>=0){const c=sim.seats[a.seat].cell;if(seated.has(c)||a.cell!==c)throw Error('double/wrong eating seat');seated.add(c)}
   }
   if(ids.size!==s.students||admitted!==inside+exited||s.students!==inside+exited+outside+pending)throw Error('population not conserved');
   maxSeat=Math.max(maxSeat,seated.size);
   // Independently reconcile aggregate statistics each tick.
   const m=sim.metrics();if(m.arrived!==s.students-pending||m.served!==served||m.unserved!==unserved||m.entryWaiting!==outside||m.measured!==waits.length)throw Error('aggregate count mismatch');
   if(Math.abs(m.avgWait-(waits.length?waits.reduce((a,b)=>a+b,0)/waits.length:0))>1e-9)throw Error('average wait mismatch');
   if(m.seated!==sim.agents.filter(a=>a.state==='eating').length||m.adequate!==sim.agents.filter(a=>a.eatStart>=0&&sim.limit-a.eatStart>=a.desired).length||m.completedEating!==sim.agents.filter(a=>a.eatEnd>=0&&a.eatEnd<=sim.time).length)throw Error('eating metric mismatch');
   if(!Object.values(m).filter(v=>typeof v==='number').every(Number.isFinite))throw Error('nonfinite metric');
  }
  const r=sim.result();expect(r.metrics.served+r.metrics.unserved).toBe(s.students);expect(r.heat).toEqual(heat);
  expect(r.traffic.reduce((a,b)=>a+b,0)).toBe(sim.agents.reduce((a,b)=>a+b.distance,0));expect(r.traffic).toEqual(traffic);
  return {r,maxSeat};
 }
 for(const population of [0,1,300,2000]){
  it('conserves population, legal steps, seats and statistics for '+population+' students',()=>{
   const s={...makeScenario(),students:population};const t=performance.now();const {r,maxSeat}=checkedRun(s);
   console.log('stress',population,Math.round(performance.now()-t),'ms',r.metrics.served,r.metrics.unserved,'max seated',maxSeat);
  },120000);
 }
 it('checks 2,000 simultaneous arrivals with workload balancing',()=>{const s={...makeScenario(),students:2000,arrival:'simultaneous' as const,policy:'fastest' as const};const {r}=checkedRun(s);expect(r.metrics.arrived).toBe(2000);expect(r.metrics.stations.every(st=>st.served>0)).toBe(true);console.log('simultaneous fastest',r.metrics.served,r.metrics.unserved)},120000);
 it('checks a seat-constrained cafeteria',()=>{const s=tiny(50);const {r,maxSeat}=checkedRun(s);expect(maxSeat).toBeLessThanOrEqual(4);expect(r.metrics.seatWait).toBeGreaterThan(0);console.log('four seat stress',r.metrics.served,r.metrics.unserved,'max seated',maxSeat)},120000);
 it('rejects no entrance, no counters, no exit, blocked exit and no usable seats',()=>{
  for(const kind of ['entrance','station','exit','table'] as const){const s=tiny();s.objects=s.objects.filter(o=>o.kind!==kind);expect(()=>new Simulation(s)).toThrow()}
  const s=tiny();s.objects.push(item('w1','wall',9,9),item('w2','wall',10,8),item('w3','wall',11,8));expect(layoutErrors(s)).toContain('An exit is blocked.');expect(()=>new Simulation(s)).toThrow();
 });
 it('zero budget prohibits purchase; undo/redo snapshots retain paid spending',()=>{
  const base=tiny();base.budget=0;const o={...item('new','wall',11,0),existing:false};expect(purchaseError(base,o)).toMatch(/budget/i);
  base.budget=25;expect(purchaseError(base,o)).toBe('');const purchased={...copy(base),objects:[...base.objects,o],spent:25};const deleted={...copy(purchased),objects:purchased.objects.filter(o=>o.id!=='new')};
  expect(deleted.spent).toBe(25);expect(copy(purchased).spent).toBe(25);expect(copy(base).spent).toBe(0);
  expect(placementError(base,item('off','table',11,0))).toMatch(/inside/i);
 });
 it('import round-trip is independent and rejects unsupported UI populations / malformed parameters',()=>{
  const s=makeScenario(),r=validateImport(JSON.parse(JSON.stringify(s)));expect(r).toEqual(s);r.objects[0].x=9;expect(s.objects[0].x).toBe(1);
  for(const students of [0,1,2000,NaN,1.5])expect(()=>validateImport({...s,students})).toThrow();
 });
 it('all playback batch sizes and fresh run-to-end give identical complete results',()=>{
  const s={...makeScenario(),students:50,minutes:15};const expected=new Simulation(s).run();
  for(const speed of [1,2,5,10]){const sim=new Simulation(s);while(!sim.done)sim.advance(speed);expect(sim.result()).toEqual(expected)}
  expect(new Simulation(copy(s)).run()).toEqual(expected);
 });
 it('optimizer on poor valid layouts: respects constraints and independently reproduces every paired trial',()=>{
  for(const budget of [0,200,3500]){
   const s=tiny(60);s.budget=budget;const r=optimize(s,12,true,true);
   expect(r.best.scenario.spent).toBeLessThanOrEqual(budget);expect(layoutErrors(r.best.scenario)).toEqual([]);expect(rank(r.best.metrics,r.baseline.metrics)).toBeLessThanOrEqual(0);
   for(const v of r.validation){const a=new Simulation({...s,seed:v.seed}).run().metrics,b=new Simulation({...r.best.scenario,seed:v.seed}).run().metrics;expect(v).toMatchObject({beforeAdequate:a.adequate,afterAdequate:b.adequate,beforeServed:a.served,afterServed:b.served,beforeWait:a.avgWait,afterWait:b.avgWait});expect(b.adequate).toBeGreaterThanOrEqual(a.adequate);expect(b.served).toBeGreaterThanOrEqual(a.served);expect(rank(b,a)).toBeLessThanOrEqual(0)}
  }
 },120000);
});

it('keeps each overflow lane at its advertised 35-slot maximum',()=>{
 const sim=new Simulation(makeScenario());expect(sim.stations.every(st=>st.overflowCells.length<=35)).toBe(true);
});

it('does not present changed individual counter speeds as a controlled comparison',()=>{
 const base=makeScenario(),current=copy(base);const station=current.objects.find(o=>o.kind==='station')!;
 station.service=60;expect(comparisonFair(base,current)).toBe(false);
 station.service=base.service;expect(comparisonFair(base,current)).toBe(true);
 current.objects.push({id:'new-counter',kind:'station',rotation:0,existing:false,x:22,y:4,service:5});current.spent=1500;
 expect(comparisonFair(base,current)).toBe(false);
 current.objects.at(-1)!.service=base.service;current.arrival='uniform';current.policy='fastest';expect(comparisonFair(base,current)).toBe(true);
});

it('prevents editor purchases that would exceed the save/load schema capacity',()=>{
 const s={...makeScenario(),width:40,height:30,budget:100000,objects:Array.from({length:600},(_,i)=>item('wall'+i,'wall',i%40,Math.floor(i/40)))};
 expect(validateImport(s)).toEqual(s);
 expect(purchaseError(s,{...item('new','wall',39,29),existing:false})).toMatch(/600/);
});

describe('independent algorithm checks',()=>{
 it('uses the expected counter choices for a near queue vs an empty farther counter',()=>{
  // First student sees empty counters. Second sees one waiting at the nearer counter.
  // At 2 cells/sec, near is 1s walk; farther is 5s around the table;
  // nearest chooses 1s; fastest compares 1+5=6s to 5s; shortest compares 1 to 0 waiting.
  for(const [policy,expected] of [['nearest',[0,0]],['shortest',[0,1]],['fastest',[0,1]],['preference',[1,0]]] as const){
    const s=tiny(2);s.policy=policy;s.objects.push(item('far','station',8,2));const sim=new Simulation(s);fixedWalk(sim);
    sim.agents[0].food=1;sim.agents[1].food=0;sim.step();
    expect(sim.agents.map(a=>a.station),policy).toEqual(expected);
  }
 });
 it('arrival patterns share individual draws and obey exact quantization and horizon',()=>{
  const s={...tiny(25),window:20,minutes:15,variation:.25};
  const modes=(['simultaneous','uniform','rush'] as const).map(arrival=>new Simulation({...s,arrival}));
  // For each fixed random draw u, simultaneous=0, uniform=floor(899.5*u/.5)*.5,
  // rush=floor(899.5*u^2.4/.5)*.5, same speed, preference, service factor.
  for(let i=0;i<s.students;i++){
   const r=rng(s.seed+Math.imul(i+1,0x9e3779b9)),u=r(),speed=.85+r()*.55,food=Math.floor(r()*10),factor=1+(r()*2-1)*s.variation;
   expect(modes.map(m=>m.agents[i].arrival)).toEqual([0,Math.floor(899.5*u/.5)*.5,Math.floor(899.5*u**2.4/.5)*.5]);
   expect(modes.every(m=>m.agents[i].speed===speed&&m.agents[i].food===food&&m.agents[i].serviceFactor===factor)).toBe(true);
   expect(modes[2].agents[i].arrival).toBeLessThanOrEqual(modes[1].agents[i].arrival);
  }
 });
 it('bottlenecks trigger at documented thresholds, not merely from elapsed time',()=>{
  const s=makeScenario(),m=new Simulation(s).metrics();
  expect(diagnose(m,s)).toEqual([]);
  const atThreshold={...m,time:60,entryWait:60,seatWait:60,blocked:60,overflow:0,peak:15,stations:[{...m.stations[0],util:.8,peak:10},{...m.stations[1],peak:12},{...m.stations[2],peak:0}]};
  expect(diagnose(atThreshold,s).map(i=>i.title)).toEqual(['No major bottleneck detected']);
  const high={...atThreshold,entryWait:61,seatWait:61,blocked:61,overflow:1,peak:16,stations:[{...m.stations[0],util:.81,peak:16},{...m.stations[1],peak:0}]};
  expect(diagnose(high,s).map(i=>i.title)).toEqual(['Serving capacity pressure','Uneven counter demand','Entrance pressure','Queue overflow','Seating shortage','Walkway congestion','Arrival surge']);
 });
});

it('counts seat wait as elapsed time, not an extra tick when a student is still waiting at deadline',()=>{
 const s=tiny(5);s.eating=30;const sim=new Simulation(s);fixedWalk(sim);const r=sim.run();
 const waiting=sim.agents.filter(a=>a.state==='seatwait');expect(waiting).toHaveLength(1);
 // Four seats held throughout the 15-minute period; fifth receives food but cannot sit.
 // Actual wait = deadline - service completion, exactly.
 expect(waiting[0].seatWait).toBe(sim.limit-waiting[0].served);
 expect(r.metrics.seatWait).toBe(sim.limit-waiting[0].served);
});

it('independently reruns every Monday Rush recommendation seed and checks full primary results',()=>{
 const s=makeScenario(),o=optimize(s,18);
 expect(o.verified).toBe(true);expect(o.tested).toBe(18);expect(o.evaluations).toBe(38);
 expect(o.baseline).toEqual(new Simulation(s).run());expect(o.best).toEqual(new Simulation(o.best.scenario).run());
 expect(layoutErrors(o.best.scenario)).toEqual([]);expect(o.best.scenario.spent).toBeLessThanOrEqual(s.budget);
 expect(comparisonFair(s,o.best.scenario)).toBe(true);
 for(const v of o.validation){const b=new Simulation({...s,seed:v.seed}).run().metrics,a=new Simulation({...o.best.scenario,seed:v.seed}).run().metrics;
  expect(v).toEqual({seed:v.seed,beforeAdequate:b.adequate,afterAdequate:a.adequate,beforeServed:b.served,afterServed:a.served,beforeWait:b.avgWait,afterWait:a.avgWait,beforeMeasured:b.measured,afterMeasured:a.measured,beforeStudentWait:b.studentWait,afterStudentWait:a.studentWait});
  expect(a.adequate).toBeGreaterThanOrEqual(b.adequate);expect(a.served).toBeGreaterThanOrEqual(b.served);expect(rank(a,b)).toBeLessThanOrEqual(0);
 }
},120000);

it('queue overlay marks overflow when the service front is occupied',()=>{
 const s=tiny(2);s.objects.push(item('wall','wall',3,4));const sim=new Simulation(s);fixedWalk(sim);sim.agents[1].arrival=3;sim.advance(6);
 expect(occupiedOverflowSlots(sim.stations[0])).toBe(1);
});
