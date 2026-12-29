import {rng} from './engine';
export type Config={buyers:number;lines:number;service:number;peak:number;split:number;layout:'clustered'|'spread';outside:boolean};
export const DEFAULT:Config={buyers:400,lines:4,service:20,peak:5,split:100,layout:'clustered',outside:true};
export const SEEDS=[42,73,119,181,257,313,419,541];
export const HORIZON=3600, EAT=1200;
export const linePositions=(layout:Config['layout'])=>layout==='clustered'?[5,10,15,20]:[4,11,18,25];
export const queueMath=(c:Config)=>{const lambda=c.buyers*Math.max(c.split,100-c.split)/100/c.peak,mu=60/c.service;return {lambda,mu,capacity:c.lines*mu,load:lambda/(c.lines*mu)}};
export type Person={id:number;arrival:number;join:number;start:number;finish:number;line:number;seat:number;outside:boolean;speed:number;group:number;service:number};
export type Outcome={wait:number;served:number;adequate:number;measured:number;people:Person[];peak:number[]};
export function simulate(c:Config,seed:number):Outcome{
 if(!Number.isInteger(c.buyers)||c.buyers<1||c.buyers>600||!Number.isInteger(c.lines)||c.lines<1||c.lines>4||c.service<10||c.service>30||![5,10].includes(c.peak)||c.split<0||c.split>100||!['clustered','spread'].includes(c.layout))throw Error('Invalid experiment configuration');
 const people:Person[]=[], arrivals:{id:number;time:number;speed:number;group:number;service:number;noise:number[]}[]=[];
 let id=0;const groups=rng(seed+199);
 while(id<c.buyers){
  const group=id, size=groups()<.35?2+Math.floor(groups()*2):1; // assumed group share/size
  const wave=groups()*100<c.split?0:1800, time=wave+groups()**1.5*c.peak*60;
  for(let j=0;j<size&&id<c.buyers;j++,id++){
   const r=rng(seed+Math.imul(id+1,0x9e3779b9));
   arrivals.push({id,time,speed:(1.3+(r()-.5)*.4)*(size>1?.9:1),group,service:c.service*(.75+.5*r()),noise:Array.from({length:4},()=>r())});
  }
 }
 // Entry decisions and physical queue joins are separate chronological events.
 type Event={time:number;type:'arrival'|'join';a:typeof arrivals[number];line:number};
 const events:Event[]=arrivals.map(a=>({time:a.time,type:'arrival',a,line:-1}));
 const lines=Array.from({length:c.lines},()=>[] as Person[]),free=Array(c.lines).fill(0) as number[],peak=Array(c.lines).fill(0) as number[];
 const xs=linePositions(c.layout), groupChoice=new Map<number,number>();
 while(events.length){
  events.sort((a,b)=>a.time-b.time||(a.type===b.type?0:a.type==='join'?-1:1)||a.a.id-b.a.id);
  const e=events.shift()!,a=e.a;
  if(e.type==='arrival'){
   const loads=lines.map(l=>l.filter(p=>p.finish>e.time).length);
   const crowd=loads.reduce((s,n)=>s+n,0), slow=1+Math.min(.8,crowd/180);
   const walk=loads.map((_,i)=>(6+Math.abs(xs[i]-(c.layout==='spread'?14:2)))/a.speed*slow);
   const costs=loads.map((n,i)=>walk[i]+n*c.service*(.55+.9*a.noise[0])+a.noise[i]*c.service*2-(groupChoice.get(a.group)===i?c.service:0));
   const line=costs.indexOf(Math.min(...costs));groupChoice.set(a.group,line);
   events.push({time:e.time+walk[line],type:'join',a,line});continue;
  }
  const line=e.line,start=Math.max(e.time,free[line]),finish=start+a.service;free[line]=finish;
  const p:Person={id:a.id,arrival:a.time,join:e.time,start,finish,line,seat:Infinity,outside:false,speed:a.speed,group:a.group,service:a.service};lines[line].push(p);people.push(p);
  peak[line]=Math.max(peak[line],lines[line].filter(q=>q.start>e.time).length);
 }
 // Fictional 100 indoor seats, available for the full 20-minute seat-time opportunity.
 const seats=Array(100).fill(0) as number[];
 for(const p of [...people].sort((a,b)=>a.finish-b.finish||a.id-b.id)){
  if(p.finish>HORIZON)continue;
  const i=seats.indexOf(Math.min(...seats)),walk=(12+Math.abs(xs[p.line]-14))/p.speed;
  const indoor=Math.max(p.finish+walk,seats[i]),outdoor=p.finish+45/p.speed;
  p.outside=c.outside&&outdoor<indoor;p.seat=p.outside?outdoor:indoor;
  if(!p.outside)seats[i]=p.seat+EAT;
 }
 const measured=people.filter(p=>p.start<=HORIZON),served=people.filter(p=>p.finish<=HORIZON).length;
 return {wait:measured.reduce((s,p)=>s+p.start-p.join,0)/Math.max(1,measured.length),measured:measured.length,served,adequate:people.filter(p=>p.seat+EAT<=HORIZON).length,people,peak};
}
export const mean=(v:number[])=>v.reduce((s,n)=>s+n,0)/v.length;
export function compare(c:Config){
 const base={...DEFAULT,buyers:c.buyers};
 const before=SEEDS.map(s=>simulate(base,s)),after=SEEDS.map(s=>simulate(c,s));
 const keys=['wait','served','adequate'] as const;
 const metrics=keys.map(k=>{const b=mean(before.map(x=>x[k])),a=mean(after.map(x=>x[k])),d=after.map((x,i)=>x[k]-before[i][k]),avg=mean(d),sd=Math.sqrt(d.reduce((s,n)=>s+(n-avg)**2,0)/(d.length-1)),margin=2.365*sd/Math.sqrt(d.length);return {key:k,before:b,after:a,delta:avg,low:avg-margin,high:avg+margin,clear:Math.abs(avg)>margin+1e-9}});
 return {base,config:{...c},before,after,metrics};
}
export type Comparison=ReturnType<typeof compare>;
