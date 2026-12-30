import {copy,placementError,uniqueObjectId,POLICIES,validateSimulation,MAX_OBJECTS,type Scenario,type ObjectItem,type Policy} from './model';
import {layoutErrors,Navigation} from './navigation';
import {Simulation,type Result,type Metrics} from './engine';
export type Candidate={scenario:Scenario;changes:string[]};
export type Validation={seed:number;beforeAdequate:number;afterAdequate:number;beforeServed:number;afterServed:number;beforeWait:number;afterWait:number;beforeMeasured:number;afterMeasured:number;beforeStudentWait:number;afterStudentWait:number};
export type Optimization={baseline:Result;best:Result;changes:string[];tested:number;seeds:number[];verified:boolean;validation:Validation[];evaluations:number};
export function rank(a:Metrics,b:Metrics){return b.adequatePct-a.adequatePct||b.servicePct-a.servicePct||(a.measured?a.p90:1e9)-(b.measured?b.p90:1e9)||(a.measured?a.avgWait:1e9)-(b.measured?b.avgWait:1e9)||a.spent-b.spent||a.blocked-b.blocked}
export function describeChanges(base:Scenario,next:Scenario):string[]{
 const changes:string[]=[];
 const added=next.objects.filter(o=>!base.objects.some(b=>b.id===o.id));
 const counters=added.filter(o=>o.kind==='station').length,tables=added.filter(o=>o.kind==='table').length;
 if(counters)changes.push('Add '+counters+' serving counter'+(counters===1?'':'s'));
 if(tables)changes.push('Add '+tables+' dining table'+(tables===1?'':'s'));
 if(next.objects.some(o=>base.objects.some(b=>b.id===o.id&&b.rotation!==o.rotation)))changes.push('Rotate serving counter');
 if(next.arrival!==base.arrival||next.window!==base.window)changes.push('Use staggered arrivals ('+next.window+' min window)');
 if(next.policy!==base.policy)changes.push('Use '+POLICIES[next.policy].toLowerCase());
 return changes;
}
export function candidates(base:Scenario,limit=18,allowSchedule=true,allowBuild=true):Candidate[]{
 const nav=new Navigation(base);
 const counters=base.objects.filter(o=>o.kind==='station');
 const doors=base.objects.filter(o=>o.kind==='entrance').flatMap(o=>nav.ports(o));
 // Candidate slots favor accessible open areas near entrances, separated from existing counters.
 const slots:Array<[number,number]>=Array.from({length:base.width*base.height},(_,i)=>[i%base.width,Math.floor(i/base.width)] as [number,number]).filter(([x,y])=>nav.valid(y*base.width+x)&&x>0&&y>0&&x<base.width-2&&y<base.height-2);
 slots.sort(([ax,ay],[bx,by])=>{const score=(x:number,y:number)=>Math.min(...doors.map(d=>nav.distance(d,y*base.width+x))) - .8*Math.min(...counters.map(c=>Math.abs(c.x-x)+Math.abs(c.y-y)));return score(ax,ay)-score(bx,by)});
 const out:Candidate[]=[{scenario:copy(base),changes:[]}];const seen=new Set<string>();
 const add=(s:Scenario,changes:string[])=>{const fingerprint=JSON.stringify([s.policy,s.arrival,s.window,s.objects]);if(out.length>=limit||seen.has(fingerprint)||s.spent>s.budget||s.objects.length>MAX_OBJECTS||layoutErrors(s).length)return;seen.add(fingerprint);out.push({scenario:s,changes:describeChanges(base,s)})};
 seen.add(JSON.stringify([base.policy,base.arrival,base.window,base.objects]));
 for(const policy of ['fastest','shortest','preference','nearest'] as Policy[]){const s=copy(base);s.policy=policy;add(s,['Use '+policy+' counter selection']);if(allowSchedule){const t=copy(s);t.arrival='uniform';t.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(t,['Stagger arrivals','Use '+policy+' counter selection'])}}
 if(allowSchedule){const s=copy(base);s.arrival='uniform';s.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(s,['Stagger arrivals'])}
 if(allowBuild&&base.spent+200<=base.budget){for(const policy of ['fastest','shortest'] as Policy[]){const s=copy(base);let added=0;for(const [x,y] of ([[26,4],[22,5],[1,5],[26,7],[26,10],[1,19],...slots.slice(0,25)] as [number,number][])){const o:ObjectItem={id:uniqueObjectId(s,'optimized-table-'+x+'-'+y),kind:'table',x,y,rotation:0,existing:false};if(placementError(s,o)||s.spent+200>s.budget)continue;s.objects.push(o);s.spent+=200;added++;if(added>=2)break}if(added){s.policy=policy;add(s,['Add '+added+' dining tables','Use '+policy+' counter selection'])}}}
 if(allowBuild&&base.spent+1500<=base.budget&&base.objects.filter(o=>o.kind==='station').length<10){for(const [x,y] of ([[22,4],[1,5],[8,5],[15,5],[21,5],...slots.filter(([x,y])=>!placementError(base,{id:uniqueObjectId(base,'trial'),kind:'station',x,y,rotation:0,existing:false})).slice(0,5)] as [number,number][])){const s=copy(base),o:ObjectItem={id:uniqueObjectId(s,'optimized-counter-'+x+'-'+y),kind:'station',x,y,rotation:0,existing:false};if(placementError(s,o))continue;s.objects.push(o);s.spent+=1500;s.policy='fastest';add(s,['Add one serving counter','Use shortest estimated completion time']);if(allowSchedule){const t=copy(s);t.arrival='uniform';t.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(t,['Add one serving counter','Stagger arrivals','Use shortest estimated completion time']);if(t.spent+200<=t.budget){const u=copy(t);let count=0;for(const [tx,ty] of [[26,4],[22,5],[1,5],[26,7],[26,10],[1,19]]){const table:ObjectItem={id:uniqueObjectId(u,'combo-table-'+tx+'-'+ty),kind:'table',x:tx,y:ty,rotation:0,existing:false};if(placementError(u,table)||u.spent+200>u.budget)continue;u.objects.push(table);u.spent+=200;count++;if(count===2)break}if(count)add(u,['Add one serving counter','Add '+count+' dining tables','Stagger arrivals','Use shortest estimated completion time'])}}}}
 if(allowBuild)for(const o of base.objects.filter(o=>o.kind==='station')){for(const rotation of [90,180,270] as const){const s=copy(base),index=s.objects.findIndex(x=>x.id===o.id),changed={...o,rotation};if(placementError(s,changed))continue;s.objects[index]=changed;s.policy='fastest';add(s,['Rotate serving counter','Use shortest estimated completion time'])}}
 return out
}
// Paired trials share the same arrivals and individual attributes. Holdout is
// evaluated only after selection, never used to choose a different candidate.
export function optimize(s:Scenario,limit=18,allowSchedule=true,allowBuild=true,progress?:(n:number,total:number)=>void):Optimization{
 s=validateSimulation(s);
 const cs=candidates(s,Math.max(1,Math.min(30,Math.floor(limit))),allowSchedule,allowBuild);
 const seeds=[s.seed,(s.seed+1)%2147483648,(s.seed+2)%2147483648];
 const total=cs.length*2+2;let evaluations=0;
 const run=(scenario:Scenario,seed:number)=>{const r=new Simulation({...scenario,seed}).run();evaluations++;progress?.(evaluations,total);return r};
 const baselineRuns=seeds.slice(0,2).map(seed=>run(s,seed));
 const safe=(a:Metrics,b:Metrics)=>a.adequate>=b.adequate&&a.served>=b.served&&rank(a,b)<=0;
 const agg=(rs:Result[])=>{const a=rs[0].metrics,b=rs[1].metrics;return {...a,adequatePct:(a.adequatePct+b.adequatePct)/2,servicePct:(a.servicePct+b.servicePct)/2,p90:(a.p90+b.p90)/2,avgWait:(a.avgWait+b.avgWait)/2,measured:Math.min(a.measured,b.measured),blocked:(a.blocked+b.blocked)/2}};
 let best=baselineRuns,changes:string[]=[];
 for(const c of cs.slice(1)){const runs=seeds.slice(0,2).map(seed=>run(c.scenario,seed));if(runs.every((r,i)=>safe(r.metrics,baselineRuns[i].metrics))&&rank(agg(runs),agg(best))<0){best=runs;changes=c.changes}}
 const holdout=run(s,seeds[2]),holdoutBest=run(best[0].scenario,seeds[2]);
 baselineRuns.push(holdout);
 const verified=changes.length>0&&safe(holdoutBest.metrics,holdout.metrics);
 if(verified)best.push(holdoutBest);else{best=baselineRuns;changes=[]}
 const validation=baselineRuns.map((r,i)=>({seed:seeds[i],beforeAdequate:r.metrics.adequate,afterAdequate:best[i].metrics.adequate,beforeServed:r.metrics.served,afterServed:best[i].metrics.served,beforeWait:r.metrics.avgWait,afterWait:best[i].metrics.avgWait,beforeMeasured:r.metrics.measured,afterMeasured:best[i].metrics.measured,beforeStudentWait:r.metrics.studentWait,afterStudentWait:best[i].metrics.studentWait}));
 return {baseline:baselineRuns[0],best:best[0],changes,tested:cs.length,seeds,verified,validation,evaluations}
}
