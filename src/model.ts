export type Kind = 'station'|'table'|'entrance'|'exit'|'barrier'|'wall'|'trash';
export type Point = {x:number;y:number};
export type ObjectItem = Point & {id:string;kind:Kind;rotation:0|90|180|270;existing:boolean;service?:number};
export type Policy = 'nearest'|'shortest'|'fastest'|'preference';
export type Arrival = 'rush'|'uniform'|'simultaneous';
export type Mode = 'sandbox'|'challenge'|'real';
export type Scenario = {version:1; name:string; width:number;height:number;objects:ObjectItem[];students:number;minutes:number;service:number;variation:number;arrival:Arrival;window:number;eating:number;policy:Policy;seed:number;budget:number;spent:number;mode:Mode;challenge?:string;observedWait?:number;observedNotes?:string};
export const MAX_OBJECTS=600;
export const OBJECTS:Record<Kind,{name:string;cost:number;size:[number,number];description:string}> = {
 station:{name:'Serving counter',cost:1500,size:[3,1],description:'One staff member, FIFO queue'},
 table:{name:'Dining table',cost:200,size:[2,1],description:'Four seats'},
 entrance:{name:'Entrance',cost:500,size:[2,1],description:'Student arrival point'},
 exit:{name:'Exit',cost:500,size:[2,1],description:'Student departure point'},
 barrier:{name:'Queue barrier',cost:50,size:[1,1],description:'Guide traffic around a queue'},
 wall:{name:'Partition',cost:25,size:[1,1],description:'Blocks movement'},
 trash:{name:'Waste station',cost:100,size:[1,1],description:'Optional disposal point'}
};
export const POLICIES:Record<Policy,string>={nearest:'Nearest counter',shortest:'Shortest queue',fastest:'Fastest estimated service',preference:'Food preference + queue'};
export const ARRIVALS:Record<Arrival,string>={rush:'Lunch rush',uniform:'Staggered',simultaneous:'All at once'};
export const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export const key=(p:Point,w:number)=>p.y*w+p.x;
export const point=(id:number,w:number):Point=>({x:id%w,y:Math.floor(id/w)});
export const dims=(o:ObjectItem):[number,number]=>o.rotation%180===90?[OBJECTS[o.kind].size[1],OBJECTS[o.kind].size[0]]:OBJECTS[o.kind].size;
export function cells(o:ObjectItem):Point[]{const [w,h]=dims(o);return Array.from({length:w*h},(_,i)=>({x:o.x+i%w,y:o.y+Math.floor(i/w)}))}
export const inBounds=(s:Scenario,p:Point)=>p.x>=0&&p.y>=0&&p.x<s.width&&p.y<s.height;
export const blocked=(s:Scenario)=>new Set(s.objects.filter(o=>o.kind!=='entrance'&&o.kind!=='exit').flatMap(o=>cells(o).map(p=>key(p,s.width))));
export function placementError(s:Scenario,o:ObjectItem){if(cells(o).some(p=>!inBounds(s,p)))return 'Keep the entire object inside the floor plan.';const occupied=new Set(s.objects.filter(x=>x.id!==o.id).flatMap(x=>cells(x).map(p=>key(p,s.width))));if(cells(o).some(p=>occupied.has(key(p,s.width))))return 'Objects cannot overlap.';return ''}
export function uniqueObjectId(s:Scenario,stem:string){let id=stem,n=2;while(s.objects.some(o=>o.id===id))id=stem+'-'+n++;return id}
export function purchaseError(s:Scenario,o:ObjectItem){if(s.objects.length>=MAX_OBJECTS)return "Maximum "+MAX_OBJECTS+" objects per floor plan.";if(s.spent+OBJECTS[o.kind].cost>s.budget)return 'Not enough improvement budget.';if(o.kind==='station'&&s.objects.filter(x=>x.kind==='station').length>=10)return 'Maximum ten serving counters.';return placementError(s,o)}
export function makeScenario(mode:Mode='sandbox',challenge='rush'):Scenario {
 const objects:ObjectItem[]=[];const add=(kind:Kind,x:number,y:number,rotation:0|90|180|270=0)=>objects.push({id:kind+'-'+objects.length,kind,x,y,rotation,existing:true});
 add('entrance',1,0); add('exit',27,21);
 add('station',4,2);add('station',10,2);add('station',16,2);
 for (const y of [8,11,14,17,20]) for(const x of [2,6,10,14,18,22,26]) add('table',x,y);
 add('trash',21,2);add('wall',0,4);add('wall',0,5);
 const s:Scenario={version:1,name:'The Monday Rush',width:30,height:22,objects,students:300,minutes:30,service:12,variation:0.25,arrival:'rush',window:5,eating:15,policy:'nearest',seed:42,budget:3500,spent:0,mode};
 if(mode==='challenge'){s.challenge=challenge;s.students=challenge==='balance'?200:challenge==='budget'?160:180;s.name=challenge==='balance'?'Double Trouble':challenge==='budget'?'Budget Crisis':'Lunch Rush';if(challenge==='balance')s.objects=s.objects.filter(o=>o.kind!=='station'||o.x!==16);if(challenge==='budget')s.budget=0;}
 if(mode==='real'){s.name='My school cafeteria';s.observedNotes='All inputs initially estimated.'}
 return s
}
export function emptyScenario():Scenario {const s=makeScenario();return {...s,name:'Untitled cafeteria',objects:[],budget:15000}}
function validateScenario(v:unknown,minStudents:number,maxStudents:number):Scenario{
 if(!v||typeof v!=='object')throw Error('Invalid scenario file.');
 const s=v as Scenario;
 const range=(n:unknown,a:number,b:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
 const integer=(n:unknown,a:number,b:number)=>range(n,a,b)&&Number.isInteger(n);
 if(s.version!==1||typeof s.name!=='string'||s.name.length>100||!integer(s.width,12,40)||!integer(s.height,10,30)||!integer(s.students,minStudents,maxStudents)||!range(s.minutes,15,60)||!range(s.service,5,60)||!range(s.variation,0,1)||!range(s.window,0,20)||!range(s.eating,5,30)||!integer(s.seed,0,2147483647)||!range(s.budget,0,100000)||!range(s.spent,0,s.budget)||!Object.hasOwn(POLICIES,s.policy)||!Object.hasOwn(ARRIVALS,s.arrival)||!['sandbox','challenge','real'].includes(s.mode)||!Array.isArray(s.objects)||s.objects.length>MAX_OBJECTS)throw Error('Scenario values or version are invalid.');
 const ids=new Set<string>();for(const o of s.objects){if(!o||typeof o.id!=='string'||!o.id||o.id.length>200||ids.has(o.id)||!Object.hasOwn(OBJECTS,o.kind)||!integer(o.x,0,s.width-1)||!integer(o.y,0,s.height-1)||![0,90,180,270].includes(o.rotation)||typeof o.existing!=='boolean'||(o.service!==undefined&&!range(o.service,5,60)))throw Error('An object is invalid.');ids.add(o.id)}
 for(const o of s.objects){const problem=placementError(s,o);if(problem)throw Error(problem)}
 if(s.objects.filter(o=>!o.existing).reduce((sum,o)=>sum+OBJECTS[o.kind].cost,0)>s.spent)throw Error('Recorded spending cannot be less than the cost of purchased objects.');
 if(s.observedWait!==undefined&&!range(s.observedWait,0,60))throw Error('Observed wait must be between 0 and 60 minutes.');
 if(s.observedNotes!==undefined&&(typeof s.observedNotes!=='string'||s.observedNotes.length>2000))throw Error('Observed notes must be text, up to 2000 characters.');
 return copy(s)
}
export const validateImport=(v:unknown)=>validateScenario(v,25,500);
// Simulation API accepts stress-test populations beyond the editor's published limits.
export const validateSimulation=(v:unknown)=>validateScenario(v,0,2000);
export const duration=(seconds:number)=>!Number.isFinite(seconds)?'—':Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');

export function comparisonFair(base:Scenario,current:Scenario){
 if(!(['students','minutes','service','variation','eating','seed','budget'] as const).every(k=>base[k]===current[k]))return false;
 const prior=new Map(base.objects.filter(o=>o.kind==='station').map(o=>[o.id,o.service??base.service]));
 return current.objects.filter(o=>o.kind==='station').every(o=>(o.service??current.service)===(prior.get(o.id)??base.service));
}
