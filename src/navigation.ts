import {blocked, cells, dims, key, point, type ObjectItem,type Scenario,type Point} from './model';
export class Navigation {
 readonly obstacles:Set<number>; readonly w:number;readonly h:number; private cache=new Map<string,number[]|null>();
 constructor(s:Scenario){this.w=s.width;this.h=s.height;this.obstacles=blocked(s)}
 valid(i:number){return Number.isInteger(i)&&i>=0&&i<this.w*this.h&&!this.obstacles.has(i)}
 neighbors(i:number):number[]{const x=i%this.w;return [x>0?i-1:-1,x<this.w-1?i+1:-1,i>=this.w?i-this.w:-1,i<this.w*(this.h-1)?i+this.w:-1].filter(n=>this.valid(n))}
 distance(a:number,b:number){return Math.abs(a%this.w-b%this.w)+Math.abs(Math.floor(a/this.w)-Math.floor(b/this.w))}
 path(a:number,b:number):number[]|null{
 if(a===b)return [];const ck=a+':'+b;if(this.cache.has(ck))return this.cache.get(ck)!;
 if(!this.valid(a)||!this.valid(b))return null;
 const open:number[]=[a],from=new Map<number,number>(),g=new Map<number,number>([[a,0]]),closed=new Set<number>();
 while(open.length){let k=0;for(let i=1;i<open.length;i++)if(g.get(open[i])!+this.distance(open[i],b)<g.get(open[k])!+this.distance(open[k],b))k=i;const u=open.splice(k,1)[0];
 if(u===b){const path:number[]=[];let p=b;while(p!==a){path.push(p);p=from.get(p)!}path.reverse();if(this.cache.size<30000)this.cache.set(ck,path);return path}
 closed.add(u);for(const n of this.neighbors(u)){if(closed.has(n))continue;const ng=g.get(u)!+1;if(ng<(g.get(n)??Infinity)){g.set(n,ng);from.set(n,u);if(!open.includes(n))open.push(n)}}
 }this.cache.set(ck,null);return null
 }
 nearby(o:ObjectItem):number[]{const [w,h]=dims(o);const p:Point[]=[];for(let i=0;i<w;i++){p.push({x:o.x+i,y:o.y-1},{x:o.x+i,y:o.y+h})}for(let i=0;i<h;i++)p.push({x:o.x-1,y:o.y+i},{x:o.x+w,y:o.y+i});return p.filter(p=>p.x>=0&&p.x<this.w&&p.y>=0&&p.y<this.h).map(p=>key(p,this.w)).filter(i=>this.valid(i))}
 ports(o:ObjectItem){return cells(o).map(p=>key(p,this.w)).filter(i=>this.valid(i))}
 station(o:ObjectItem):number[]{const [w,h]=dims(o),r=o.rotation;const x=o.x+Math.floor(w/2),y=o.y+Math.floor(h/2);const d=r===0?[0,1]:r===90?[-1,0]:r===180?[0,-1]:[1,0];const a:Point={x:d[0]===1?o.x+w:d[0]===-1?o.x-1:x,y:d[1]===1?o.y+h:d[1]===-1?o.y-1:y};const ids:number[]=[];for(let k=0;k<7;k++){const p={x:a.x+d[0]*k,y:a.y+d[1]*k};if(p.x<0||p.y<0||p.x>=this.w||p.y>=this.h||!this.valid(key(p,this.w)))break;ids.push(key(p,this.w))}return ids.length?ids:this.nearby(o).slice(0,1)}
}
export function layoutErrors(s:Scenario):string[]{
 const nav=new Navigation(s),errors:string[]=[];const entrances=s.objects.filter(o=>o.kind==='entrance').flatMap(o=>nav.ports(o)),exits=s.objects.filter(o=>o.kind==='exit').flatMap(o=>nav.ports(o));const stations=s.objects.filter(o=>o.kind==='station'),tables=s.objects.filter(o=>o.kind==='table');
 if(!entrances.length)errors.push('Add an accessible entrance.');if(!exits.length)errors.push('Add an accessible exit.');if(!stations.length)errors.push('Add a serving counter.');if(stations.length>10)errors.push('Use no more than ten serving counters.');if(!tables.length)errors.push('Add a dining table.');
 const reachable=(a:number[],b:number[])=>a.some(x=>b.some(y=>nav.path(x,y)!==null));
 for(const o of stations)if(!reachable(entrances,nav.station(o).slice(0,1)))errors.push('A serving counter cannot be reached from an entrance.');
 for(const o of tables)if(!reachable(entrances,nav.nearby(o)))errors.push('A dining table is inaccessible.');
 if(entrances.length&&exits.length&&!reachable(entrances,exits))errors.push('The exit is blocked.');
 return [...new Set(errors)]
}
