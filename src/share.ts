import {ARRIVALS,POLICIES,makeScenario,validateImport,MAX_OBJECTS,type Kind,type Scenario,type ObjectItem} from './model';
import {layoutErrors} from './navigation';
const kinds:Kind[]=['station','table','entrance','exit','barrier','wall'];
const policies=Object.keys(POLICIES) as Scenario['policy'][];
const arrivals=Object.keys(ARRIVALS) as Scenario['arrival'][];
const PREFIX='#setup=';
const MAX_LENGTH=24000;
const index=(n:unknown,values:readonly unknown[])=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<values.length;
export function decodeSetup(hash:string):Scenario|null{
 try{
  if(!hash.startsWith(PREFIX))return null;
  const token=hash.slice(PREFIX.length);
  if(!token||token.length>MAX_LENGTH||!/^[A-Za-z0-9_-]+$/.test(token))return null;
  const data:unknown=JSON.parse(atob(token.replace(/-/g,'+').replace(/_/g,'/')));
  if(!Array.isArray(data)||data.length!==6||data[0]!==1||!index(data[3],arrivals)||!index(data[4],policies)||!Array.isArray(data[5])||data[5].length>MAX_OBJECTS)return null;
  const objects:ObjectItem[]=data[5].map((row:unknown,i:number)=>{
   if(!Array.isArray(row)||(row.length!==4&&row.length!==5)||!index(row[0],kinds)||row.length===5&&(row[0]!==0||typeof row[4]!=='number'))throw Error('Invalid layout');
   const kind=kinds[row[0]];
   return {kind,id:kind+'-'+i,x:row[1],y:row[2],rotation:row[3],existing:true,...(row.length===5?{service:row[4]}:{})};
  });
  const scenario=validateImport({...makeScenario(),service:data[1],window:data[2],arrival:arrivals[data[3]],policy:policies[data[4]],objects});
  return layoutErrors(scenario).length?null:scenario;
 }catch{return null}
}
export function setupHash(s:Scenario):string{
 const data=[1,s.service,s.window,arrivals.indexOf(s.arrival),policies.indexOf(s.policy),s.objects.map(o=>[kinds.indexOf(o.kind),o.x,o.y,o.rotation,...(o.kind==='station'&&o.service!==undefined?[o.service]:[])])];
 const hash=PREFIX+btoa(JSON.stringify(data)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 if(!decodeSetup(hash))throw Error('Fix the layout before sharing.');
 return hash;
}
export function setupUrl(s:Scenario,base:string):string{const url=new URL(base);url.search='';url.hash=setupHash(s);return url.toString()}
