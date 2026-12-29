import {copy,key,point,duration,validateSimulation,type Scenario,type ObjectItem} from './model';
import {Navigation,layoutErrors,layoutSeats,stationLanes} from './navigation';
export const DT=.5;
export type State='pending'|'entering'|'queue'|'service'|'seatwait'|'toSeat'|'eating'|'leaving'|'exited'|'unserved';
export type Agent={id:number;arrival:number;state:State;cell:number;prev:number;movedAt:number;admitted:number;path:number[];target:number;speed:number;walkCredit:number;food:number;serviceFactor:number;station:number;join:number;start:number;served:number;seat:number;eatStart:number;eatEnd:number;blocked:number;stuck:number;distance:number;seatWait:number;desired:number};
export type Station={object:ObjectItem;cells:number[];overflowCells:number[];queue:number[];active:number;finish:number;busy:number;peak:number;overflow:number;served:number};
export function occupiedOverflowSlots(st:Pick<Station,'queue'|'active'|'cells'|'overflowCells'>){return Math.min(st.overflowCells.length,Math.max(0,st.queue.length+(st.active>=0?1:0)-st.cells.length))}
export type Seat={cell:number;table:string;agent:number};
export type Metrics={time:number;arrived:number;entryWaiting:number;entryWait:number;served:number;unserved:number;waiting:number;avgWait:number;p90:number;measured:number;adequate:number;adequatePct:number;servicePct:number;avgOpportunity:number;completedEating:number;eatingStarted:number;seatWait:number;seated:number;seats:number;seatUtil:number;blocked:number;overflow:number;queue:number;peak:number;studentWait:number;walking:number;spent:number;stations:{id:string;queue:number;peak:number;util:number;served:number;overflow:number}[]};
export type Result={scenario:Scenario;metrics:Metrics;heat:number[];traffic:number[];history:{time:number;queue:number;served:number}[];issues:Issue[]};
export type Issue={title:string;detail:string;severity:'high'|'medium'|'low'};
export function rng(seed:number){let x=seed>>>0;return ()=>{x+=0x6D2B79F5;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export const percentile=(a:number[],p:number)=>a.length?[...a].sort((a,b)=>a-b)[Math.max(0,Math.ceil(a.length*p)-1)]:0;
export class Simulation{
 readonly s:Scenario;readonly nav:Navigation;readonly agents:Agent[];readonly stations:Station[];readonly seats:Seat[];readonly entrances:number[];readonly exits:number[];readonly heat:number[];readonly traffic:number[];readonly history:Result['history']=[];readonly limit:number;
 time=0;done=false;seatTime=0;nextArrival=0;private order:Agent[];private occ=new Int16Array(0);
 constructor(s:Scenario){
 s=validateSimulation(s);this.s=s;this.nav=new Navigation(s);const errors=layoutErrors(s);if(errors.length)throw Error(errors[0]);this.limit=s.minutes*60;this.heat=Array(s.width*s.height).fill(0);this.traffic=[...this.heat];this.occ=new Int16Array(this.heat.length);
 this.entrances=s.objects.filter(o=>o.kind==='entrance').flatMap(o=>this.nav.ports(o));this.exits=s.objects.filter(o=>o.kind==='exit').flatMap(o=>this.nav.ports(o));
 const used=new Set<number>(),lanes=stationLanes(s,this.nav);this.stations=s.objects.filter(o=>o.kind==='station').map(object=>({object,cells:lanes.get(object.id)!,overflowCells:[],queue:[],active:-1,finish:0,busy:0,peak:0,overflow:0,served:0}));this.stations.forEach(st=>st.cells.forEach(c=>used.add(c)));
 this.seats=layoutSeats(s,this.nav);const seatCells=new Set(this.seats.map(seat=>seat.cell));
 for(const c of [...this.entrances,...this.exits,...seatCells])used.add(c);
 for(const st of this.stations){const open=[st.cells.at(-1)!],seen=new Set(open);while(open.length&&st.overflowCells.length<35){const u=open.shift()!;for(const n of this.nav.neighbors(u)){if(seen.has(n))continue;seen.add(n);open.push(n);if(!used.has(n)){st.overflowCells.push(n);used.add(n);if(st.overflowCells.length===35)break}}}}
 if(!this.seats.length)throw Error('No usable dining seats.');
 this.agents=Array.from({length:s.students},(_,id)=>{const r=rng(s.seed+Math.imul(id+1,0x9e3779b9));const u=r();const span=Math.min(s.window*60,this.limit-DT);const arrival=s.arrival==='simultaneous'?0:s.arrival==='uniform'?u*span:Math.pow(u,2.4)*span;return {id,arrival:Math.floor(arrival/DT)*DT,state:'pending',cell:-1,prev:-1,movedAt:-1,admitted:-1,path:[],target:-1,speed:0.85+r()*.55,walkCredit:0,food:Math.floor(r()*10),serviceFactor:1+(r()*2-1)*s.variation,station:-1,join:-1,start:-1,served:-1,seat:-1,eatStart:-1,eatEnd:-1,blocked:0,stuck:0,distance:0,seatWait:0,desired:s.eating*60}});
 this.order=[...this.agents].sort((a,b)=>a.arrival-b.arrival||a.id-b.id);
 }
 private route(a:Agent,target:number){if(a.target===target&&a.path.length)return true;if(a.cell===target){a.target=target;a.path=[];return true}const path=this.nav.path(a.cell,target);if(!path)return false;a.target=target;a.path=[...path];return true}
 private queueTarget(st:Station,index:number){const slots=[...st.cells,...st.overflowCells];return slots[Math.min(index,slots.length-1)]}
 private join(a:Agent,dt:number){let best=-1,cost=Infinity;
 for(let i=0;i<this.stations.length;i++){const st=this.stations[i],target=this.queueTarget(st,st.queue.length+(st.active>=0?1:0)),p=this.nav.path(a.cell,target);if(!p)continue;const distance=(this.nav.path(a.cell,st.cells[0])?.length??p.length)/a.speed;const workload=st.queue.length*(st.object.service??this.s.service)+Math.max(0,st.finish-this.time);let c=this.s.policy==='nearest'?distance:this.s.policy==='shortest'?st.queue.length*1000+distance:distance+workload;if(this.s.policy==='preference'&&a.food%this.stations.length!==i)c+=this.s.service*2;if(c<cost){cost=c;best=i}}
 if(best<0){a.blocked+=dt;return}const st=this.stations[best];a.station=best;a.join=this.time;a.state='queue';st.queue.push(a.id);const length=st.queue.length;st.peak=Math.max(st.peak,length);if(length+(st.active>=0?1:0)>st.cells.length)st.overflow++;this.route(a,this.queueTarget(st,length-1+(st.active>=0?1:0)))
 }
 private reserve(a:Agent){const options=this.seats.map((seat,i)=>({seat,i})).filter(o=>o.seat.agent<0).sort((x,y)=>this.nav.distance(a.cell,x.seat.cell)-this.nav.distance(a.cell,y.seat.cell));for(const {seat,i} of options){if(this.route(a,seat.cell)){seat.agent=a.id;a.seat=i;a.state='toSeat';return}}}
 private leave(a:Agent){if(a.seat>=0){this.seats[a.seat].agent=-1;a.seat=-1}a.state='leaving';for(const c of [...this.exits].sort((x,y)=>this.nav.distance(a.cell,x)-this.nav.distance(a.cell,y))){if(this.route(a,c))return}}
 private move(a:Agent,dt:number){if(!a.path.length)return;a.walkCredit=Math.min(1.5,a.walkCredit+a.speed*dt);if(a.walkCredit<1)return;const next=a.path[0];if(this.occ[next]>=3&&a.stuck<8){a.blocked+=dt;a.stuck+=dt;return}this.occ[a.cell]--;this.occ[next]++;a.prev=a.cell;a.cell=next;a.movedAt=this.time;a.path.shift();a.distance++;a.walkCredit-=1;a.stuck=0;this.traffic[next]++}
 step(){if(this.done)return;
 const dt=Math.min(DT,this.limit-this.time);this.time=Math.min(this.limit,this.time+DT);
 // Admit at most one student per door per tick, only into available space.
 const ports=this.entrances.filter(c=>this.occ[c]<2);
 while(ports.length&&this.nextArrival<this.order.length&&this.order[this.nextArrival].arrival<=this.time){const a=this.order[this.nextArrival++];const idx=a.id%ports.length;a.cell=ports.splice(idx,1)[0];a.prev=a.cell;a.admitted=this.time;a.state='entering';this.occ[a.cell]++}

 for(const st of this.stations){
 if(st.active>=0){st.busy+=dt;const a=this.agents[st.active];if(this.time>=st.finish){a.served=this.time;a.state='seatwait';st.served++;st.active=-1}}
 if(st.active<0&&st.queue.length){const a=this.agents[st.queue[0]];if(a.cell===st.cells[0]){st.queue.shift();st.active=a.id;a.state='service';a.start=this.time;a.path=[];a.target=a.cell;st.finish=this.time+Math.max(DT,Math.round((st.object.service??this.s.service)*a.serviceFactor/DT)*DT)}}
 for(let k=0;k<st.queue.length;k++){const a=this.agents[st.queue[k]],target=this.queueTarget(st,k+(st.active>=0?1:0));if(target!==a.target)this.route(a,target)}
 }
 for(const a of this.agents){
 if(a.state==='pending'||a.state==='exited'||a.state==='unserved')continue;
 if(a.state==='entering')this.join(a,dt);
 if(a.state==='seatwait'){if(a.served<this.time)a.seatWait+=dt;this.reserve(a)}
 if(a.state==='eating'){this.seatTime+=dt;if(this.time>=a.eatEnd)this.leave(a)}
 if(a.state==='queue'||a.state==='toSeat'||a.state==='leaving')this.move(a,dt);
 if(a.state==='toSeat'&&a.cell===a.target){a.state='eating';a.eatStart=this.time;a.eatEnd=this.time+a.desired}
 if(a.state==='leaving'&&this.exits.includes(a.cell)){this.occ[a.cell]--;a.state='exited';a.cell=-1}
 if(a.cell>=0)this.heat[a.cell]+=dt;
 }
 if(Math.round(this.time/DT)%60===0||this.time===this.limit)this.history.push({time:this.time,queue:this.stations.reduce((a,x)=>a+x.queue.length,0),served:this.agents.filter(a=>a.served>=0).length});
 if(this.time>=this.limit){this.done=true;for(const a of this.agents){if(a.state!=='exited'&&a.served<0)a.state='unserved';if(a.seat>=0){this.seats[a.seat].agent=-1;a.seat=-1}}}
 }
 advance(n:number){for(let i=0;i<n&&!this.done;i++)this.step()}
 run(){while(!this.done)this.advance(200);return this.result()}
 metrics():Metrics{
 const arrived=this.agents.filter(a=>a.arrival<=this.time),served=arrived.filter(a=>a.served>=0),waits=arrived.filter(a=>a.start>=0).map(a=>a.start-a.join),seated=arrived.filter(a=>a.eatStart>=0);
 const total=(v:number[])=>v.reduce((a,b)=>a+b,0);const adequate=seated.filter(a=>this.limit-a.eatStart>=a.desired).length;
 return {time:this.time,arrived:arrived.length,entryWaiting:arrived.filter(a=>a.admitted<0).length,entryWait:total(arrived.map(a=>(a.admitted<0?this.time:a.admitted)-a.arrival)),served:served.length,unserved:arrived.length-served.length,waiting:this.stations.reduce((a,s)=>a+s.queue.length,0),avgWait:waits.length?total(waits)/waits.length:0,p90:percentile(waits,.9),measured:waits.length,adequate,adequatePct:this.s.students?adequate/this.s.students*100:0,servicePct:this.s.students?served.length/this.s.students*100:0,avgOpportunity:seated.length?total(seated.map(a=>Math.max(0,this.limit-a.eatStart)))/seated.length:0,completedEating:seated.filter(a=>a.eatEnd<=this.time).length,eatingStarted:seated.length,seatWait:total(arrived.map(a=>a.seatWait)),seated:seated.filter(a=>a.state==='eating').length,seats:this.seats.length,seatUtil:this.time?this.seatTime/(this.seats.length*this.time):0,blocked:total(arrived.map(a=>a.blocked)),overflow:this.stations.reduce((a,s)=>a+s.overflow,0),queue:this.stations.reduce((a,s)=>a+s.queue.length,0),peak:Math.max(0,...this.stations.map(s=>s.peak)),studentWait:total(waits)+total(arrived.filter(a=>a.join>=0&&a.start<0).map(a=>this.time-a.join)),walking:total(arrived.map(a=>a.distance)),spent:this.s.spent,stations:this.stations.map(s=>({id:s.object.id,queue:s.queue.length,peak:s.peak,util:this.time?s.busy/this.time:0,served:s.served,overflow:s.overflow}))}
 }
 result():Result{const metrics=this.metrics();return {scenario:copy(this.s),metrics,heat:[...this.heat],traffic:[...this.traffic],history:[...this.history],issues:diagnose(metrics,this.s)}}
}
export function diagnose(m:Metrics,s:Scenario):Issue[]{const issues:Issue[]=[];if(m.time===0)return issues;
 if(m.stations.some(st=>st.util>.8&&st.peak>10))issues.push({title:'Serving capacity pressure',detail:'A counter was busy over 80% of elapsed time with a queue above 10. Capacity may be limiting service.',severity:'high'});
 if(m.stations.length>1&&Math.max(...m.stations.map(st=>st.peak))-Math.min(...m.stations.map(st=>st.peak))>12)issues.push({title:'Uneven counter demand',detail:'Peak queue lengths differ by more than 12. Try a workload-based selection policy.',severity:'high'});
 if(m.entryWait>60)issues.push({title:'Entrance pressure',detail:Math.round(m.entryWait/60)+' student-minutes waiting to enter the cafeteria.',severity:'medium'});
 if(m.overflow>0)issues.push({title:'Queue overflow',detail:m.overflow+' arrivals exceeded the designated queue length. The queue may need more room.',severity:'medium'});
 if(m.seatWait>60)issues.push({title:'Seating shortage',detail:Math.round(m.seatWait/60)+' student-minutes waiting for seats. More seating or turnover may help.',severity:'high'});
 if(m.blocked>60)issues.push({title:'Walkway congestion',detail:Math.round(m.blocked/60)+' student-minutes of movement delays were recorded.',severity:'medium'});
 if(s.arrival!=='uniform'&&m.peak>15)issues.push({title:'Arrival surge',detail:'An early rush contributed to a large queue; staggered arrivals are worth testing.',severity:'low'});
 if(!issues.length)issues.push({title:'No major bottleneck detected',detail:'Continue the run to collect more evidence.',severity:'low'});return issues}
