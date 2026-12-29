import {ARRIVALS,OBJECTS,POLICIES,type Policy,type Scenario} from './model';

export const POLICY_EXPLANATIONS:Record<Policy,string>={
 nearest:'Students pick the nearest counter, even if its line is long.',
 shortest:'Students favor the shortest line, using walking time to break close choices.',
 fastest:'Students pick the counter with the shortest estimated walk and service wait.',
 preference:'Students weigh food preference, walking time and counter workload.'
};

type Change={label:string;cost:number};
const arrivalLabel=(s:Scenario)=>ARRIVALS[s.arrival]+(s.arrival==='simultaneous'?'': ' ('+s.window+' min window)');

export function recommendationDetails(before:Scenario,after:Scenario):Change[]{
 const rows:Change[]=[];
 if(before.policy!==after.policy)rows.push({label:'Selection rule: '+POLICIES[before.policy]+' → '+POLICIES[after.policy],cost:0});
 if(before.arrival!==after.arrival||before.window!==after.window)rows.push({label:'Arrival timing: '+arrivalLabel(before)+' → '+arrivalLabel(after),cost:0});
 const prior=new Map(before.objects.map(o=>[o.id,o]));
 for(const kind of Object.keys(OBJECTS) as (keyof typeof OBJECTS)[]){
  const added=after.objects.filter(o=>o.kind===kind&&!prior.has(o.id));
  if(added.length)rows.push({label:'Layout: add '+added.length+' '+OBJECTS[kind].name.toLowerCase()+(added.length===1?'':'s'),cost:added.length*OBJECTS[kind].cost});
 }
 for(const o of after.objects){
  const old=prior.get(o.id);
  if(old&&old.rotation!==o.rotation){
   const label=o.kind==='station'?'Counter '+(before.objects.filter(x=>x.kind==='station').findIndex(x=>x.id===o.id)+1):OBJECTS[o.kind].name;
   rows.push({label:'Layout: rotate '+label+' from '+old.rotation+'° to '+o.rotation+'°',cost:0});
  }
 }
 return rows;
}
