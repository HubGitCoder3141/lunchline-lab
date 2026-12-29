import {copy,placementError,type Scenario,type ObjectItem,type Policy} from './model';
import {layoutErrors} from './navigation';
import {Simulation,type Result,type Metrics} from './engine';
export type Candidate={scenario:Scenario;changes:string[]};
export type Optimization={baseline:Result;best:Result;changes:string[];tested:number;seeds:number[];verified:boolean};
export function rank(a:Metrics,b:Metrics){return b.adequatePct-a.adequatePct||b.servicePct-a.servicePct||(a.measured?a.p90:1e9)-(b.measured?b.p90:1e9)||(a.measured?a.avgWait:1e9)-(b.measured?b.avgWait:1e9)||a.spent-b.spent||a.blocked-b.blocked}
export function candidates(base:Scenario,limit=18,allowSchedule=true,allowBuild=true):Candidate[]{
 const out:Candidate[]=[{scenario:copy(base),changes:[]}];const seen=new Set<string>();
 const add=(s:Scenario,changes:string[])=>{const fingerprint=JSON.stringify([s.policy,s.arrival,s.window,s.objects]);if(out.length>=limit||seen.has(fingerprint)||s.spent>s.budget||layoutErrors(s).length)return;seen.add(fingerprint);out.push({scenario:s,changes})};
 seen.add(JSON.stringify([base.policy,base.arrival,base.window,base.objects]));
 for(const policy of ['fastest','shortest','preference','nearest'] as Policy[]){const s=copy(base);s.policy=policy;add(s,['Use '+policy+' counter selection']);if(allowSchedule){const t=copy(s);t.arrival='uniform';t.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(t,['Stagger arrivals','Use '+policy+' counter selection'])}}
 if(allowSchedule){const s=copy(base);s.arrival='uniform';s.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(s,['Stagger arrivals'])}
 if(allowBuild&&base.spent+400<=base.budget){for(const policy of ['fastest','shortest'] as Policy[]){const s=copy(base);let added=0;for(const [x,y] of [[26,4],[22,5],[1,5],[26,7],[26,10],[1,19]]){const o:ObjectItem={id:'optimized-table-'+x+'-'+y,kind:'table',x,y,rotation:0,existing:false};if(placementError(s,o)||s.spent+200>s.budget)continue;s.objects.push(o);s.spent+=200;added++;if(added>=2)break}if(added){s.policy=policy;add(s,['Add '+added+' dining tables','Use '+policy+' counter selection'])}}}
 if(allowBuild&&base.spent+1500<=base.budget&&base.objects.filter(o=>o.kind==='station').length<10){for(const [x,y] of [[22,4],[1,5],[8,5],[15,5],[21,5]]){const s=copy(base),o:ObjectItem={id:'optimized-counter-'+x+'-'+y,kind:'station',x,y,rotation:0,existing:false};if(placementError(s,o))continue;s.objects.push(o);s.spent+=1500;s.policy='fastest';add(s,['Add one serving counter','Use fastest estimated service']);if(allowSchedule){const t=copy(s);t.arrival='uniform';t.window=Math.min(20,base.minutes-1,Math.max(5,base.window));add(t,['Add one serving counter','Stagger arrivals','Use fastest estimated service']);if(t.spent+400<=t.budget){const u=copy(t);let count=0;for(const [tx,ty] of [[26,4],[22,5],[1,5],[26,7],[26,10],[1,19]]){const table:ObjectItem={id:'combo-table-'+tx+'-'+ty,kind:'table',x:tx,y:ty,rotation:0,existing:false};if(placementError(u,table))continue;u.objects.push(table);u.spent+=200;count++;if(count===2)break}if(count)add(u,['Add one serving counter','Add '+count+' dining tables','Stagger arrivals','Use fastest estimated service'])}}}}
 for(const o of base.objects.filter(o=>o.kind==='station')){for(const rotation of [90,180,270] as const){const s=copy(base),index=s.objects.findIndex(x=>x.id===o.id),changed={...o,rotation};if(placementError(s,changed))continue;s.objects[index]=changed;s.policy='fastest';add(s,['Rotate serving counter','Use fastest estimated service'])}}
 return out
}
export function optimize(s:Scenario,limit=18,allowSchedule=true,allowBuild=true,progress?:(n:number,total:number)=>void):Optimization{
 const cs=candidates(s,limit,allowSchedule,allowBuild),seeds=[s.seed,s.seed+1],baseline=new Simulation(s).run();let best=baseline,changes:string[]=[];let bestCheck=new Simulation({...s,seed:seeds[1]}).run();let tested=1;progress?.(1,cs.length);
 for(const c of cs.slice(1)){const r=new Simulation(c.scenario).run();if(rank(r.metrics,best.metrics)<0){const check=new Simulation({...c.scenario,seed:seeds[1]}).run();if(rank(check.metrics,bestCheck.metrics)<=0){best=r;bestCheck=check;changes=c.changes}}tested++;progress?.(tested,cs.length)}
 return {baseline,best,changes,tested,seeds,verified:true}
}
