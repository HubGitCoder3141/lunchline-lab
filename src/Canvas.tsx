import {useEffect,useRef,useState} from 'react';
import {dims,OBJECTS,key,type Scenario,type ObjectItem,type Point,type Kind,placementError,purchaseError,uniqueObjectId} from './model';
import {Navigation,layoutSeats} from './navigation';
import type {Simulation,Result} from './engine';
export type Overlay='none'|'heat'|'queue'|'traffic'|'seats';
export type Tool='select'|'move'|'delete'|Kind;
const C=32,M=26;
type Props={scenario:Scenario;simulation?:Simulation|null;result?:Result|null;revision?:number;playing?:boolean;speed?:number;overlay?:Overlay;heatMax?:number;tool?:Tool;rotation?:0|90|180|270;selected?:string|null;onCell?:(p:Point)=>void;mini?:boolean};
const colors=['#f59e0b','#0ea5e9','#ef4444','#8b5cf6','#10b981','#eab308','#4361ee'];
function rounded(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function renderObject(ctx:CanvasRenderingContext2D,o:ObjectItem,selected:boolean,mini:boolean){
 const [w,h]=dims(o),x=M+o.x*C,y=M+o.y*C,W=w*C,H=h*C;
 ctx.save();ctx.translate(x,y);if(selected){ctx.strokeStyle='#0071e3';ctx.lineWidth=2;ctx.strokeRect(-3,-3,W+6,H+6);for(const [a,b] of [[-3,-3],[W+3,-3],[-3,H+3],[W+3,H+3]]){ctx.fillStyle='#fff';ctx.fillRect(a-3,b-3,6,6);ctx.strokeRect(a-3,b-3,6,6)}}
 if(o.kind==='station'){
 rounded(ctx,2,5,W-4,H-3,5,'#c2410c');rounded(ctx,2,0,W-4,H-5,5,'#fb923c','#c2410c');
 const vertical=o.rotation%180===90;ctx.save();if(vertical){ctx.translate(W,0);ctx.rotate(Math.PI/2)}const length=vertical?H:W;
 for(let i=0;i<3;i++){rounded(ctx,8+i*(length-16)/3,5,(length-27)/3,15,3,['#fef3c7','#a7f3d0','#fecaca'][i],'#b45309')}
 ctx.fillStyle='#fff7ed';ctx.fillRect(length-17,5,8,15);ctx.restore();
 }else if(o.kind==='table'){
 const vertical=o.rotation%180===90;ctx.save();if(vertical){ctx.translate(W,0);ctx.rotate(Math.PI/2)}const length=vertical?H:W;
 for(const sx of [9,length-23]){rounded(ctx,sx,-9,14,12,3,'#bae6fd','#0284c7');rounded(ctx,sx,25,14,12,3,'#bae6fd','#0284c7')}
 rounded(ctx,3,4,length-6,27,5,'#0369a1');rounded(ctx,3,0,length-6,26,5,'#7dd3fc','#0284c7');ctx.strokeStyle='#38bdf8';ctx.beginPath();ctx.moveTo(10,13);ctx.lineTo(length-10,13);ctx.stroke();ctx.restore();
 }else if(o.kind==='entrance'||o.kind==='exit'){
 const isIn=o.kind==='entrance';rounded(ctx,1,1,W-2,H-2,4,isIn?'#a7f3d0':'#ddd6fe',isIn?'#10b981':'#8b5cf6');ctx.strokeStyle=isIn?'#047857':'#6d28d9';ctx.lineWidth=2;ctx.beginPath();const cx=W/2,cy=H/2,d=isIn?1:-1;ctx.moveTo(cx,cy-7*d);ctx.lineTo(cx,cy+7*d);ctx.moveTo(cx-5,cy+2*d);ctx.lineTo(cx,cy+7*d);ctx.lineTo(cx+5,cy+2*d);ctx.stroke();
 }else if(o.kind==='wall'){rounded(ctx,1,1,W-2,H-2,2,'#334155','#1e293b');ctx.fillStyle='#64748b';ctx.fillRect(3,3,W-6,4)}
 else if(o.kind==='barrier'){ctx.strokeStyle='#eab308';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(5,H/2);ctx.lineTo(W-5,H/2);ctx.stroke();for(const x of [5,W-5]){ctx.fillStyle='#a16207';ctx.beginPath();ctx.arc(x,H/2,4,0,Math.PI*2);ctx.fill()}}
 else{rounded(ctx,5,3,W-10,H-4,4,'#14b8a6','#0f766e');ctx.fillStyle='#ccfbf1';ctx.fillRect(9,5,W-18,5);ctx.fillStyle='#f0fdfa';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#f0fdfa';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(W/2-4,15);ctx.lineTo(W/2+4,15);ctx.moveTo(W/2-3,17);ctx.lineTo(W/2-2,23);ctx.lineTo(W/2+2,23);ctx.lineTo(W/2+3,17);ctx.stroke()}
 ctx.restore();
}
export function FloorCanvas({scenario:s,simulation:sim,result,revision,playing=false,speed=1,overlay='none',heatMax,tool='select',rotation=0,selected,onCell,mini=false}:Props){
 const ref=useRef<HTMLCanvasElement>(null);const [hover,setHover]=useState<Point|null>(null);const keyboardCell=useRef<Point>({x:0,y:0});
 const logicalW=s.width*C+M*2,logicalH=s.height*C+M*2;
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=logicalW*dpr;canvas.height=logicalH*dpr;const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
 const nav=new Navigation(s);const staticSeats=overlay==='seats'&&!sim?layoutSeats(s,nav):[];let raf=0;const start=performance.now();const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const draw=(now:number)=>{
 ctx.fillStyle='#f5f5f7';ctx.fillRect(0,0,logicalW,logicalH);
 rounded(ctx,M-7,M-7,s.width*C+14,s.height*C+14,3,'#b5bdc6');rounded(ctx,M-3,M-3,s.width*C+6,s.height*C+6,1,'#ffffff','#808a97');
 for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){ctx.fillStyle=(x+y)%2?'#fafbfc':'#ffffff';ctx.fillRect(M+x*C,M+y*C,C,C);ctx.strokeStyle='#e3e5e8';ctx.lineWidth=.45;ctx.strokeRect(M+x*C,M+y*C,C,C)}
 const data=overlay==='heat'?(sim?.heat??result?.heat):overlay==='traffic'?(sim?.traffic??result?.traffic):null;
 if(data){const max=heatMax??Math.max(1,...data);data.forEach((v,i)=>{if(!v)return;const p=v/max;ctx.fillStyle='rgba('+ (overlay==='heat'?'239,68,68':'14,165,233')+','+Math.min(.78,Math.sqrt(p)*.8)+')';ctx.fillRect(M+i%s.width*C,M+Math.floor(i/s.width)*C,C,C)})}
 const stations=sim?.stations??s.objects.filter(o=>o.kind==='station').map(o=>({object:o,cells:nav.station(o),queue:[],overflowCells:[]}));
 if(overlay==='queue')for(const st of stations){for(const [i,c] of [...st.cells,...st.overflowCells.slice(0,Math.max(0,st.queue.length-st.cells.length))].entries()){ctx.strokeStyle=i<st.cells.length?'#10b981':'#ef4444';ctx.setLineDash([4,3]);ctx.strokeRect(M+c%s.width*C+3,M+Math.floor(c/s.width)*C+3,C-6,C-6);ctx.setLineDash([]);ctx.fillStyle='#047857';ctx.font='10px sans-serif';ctx.fillText(String(i+1),M+c%s.width*C+6,M+Math.floor(c/s.width)*C+12)}}
 for(const o of s.objects)renderObject(ctx,o,selected===o.id,mini);
 stations.forEach((st,i)=>{if(mini)return;const [w]=dims(st.object);ctx.font='600 13px IBM Plex Sans, sans-serif';ctx.textAlign='center';ctx.fillStyle='#14213d';ctx.fillText('Counter '+(i+1),M+(st.object.x+w/2)*C,M+st.object.y*C-5)})
 if(overlay==='seats')for(const seat of sim?.seats??staticSeats){const x=M+(seat.cell%s.width+.5)*C,y=M+(Math.floor(seat.cell/s.width)+.5)*C;ctx.fillStyle=seat.agent<0?'#10b981':'#f59e0b';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText(seat.agent<0?'+':'•',x,y+3)}
 if(sim&&!mini){const stack=new Map<number,number>();for(const a of sim.agents){if(a.cell<0||a.state==='pending'||a.state==='exited')continue;const n=stack.get(a.cell)??0;stack.set(a.cell,n+1);const theta=n*2.4+a.id*.17;const offset=n?Math.min(11,4+n*1.2):0;const alpha=playing&&!reduced&&a.prev>=0?Math.max(0,Math.min(1,(sim.time-a.movedAt+(now-start)*speed/1000)/.5)):1;const px=a.prev>=0?a.prev%s.width:a.cell%s.width,py=a.prev>=0?Math.floor(a.prev/s.width):Math.floor(a.cell/s.width);const x=M+(px+(a.cell%s.width-px)*alpha+.5)*C+Math.cos(theta)*offset,y=M+(py+(Math.floor(a.cell/s.width)-py)*alpha+.5)*C+Math.sin(theta)*offset;ctx.fillStyle='#14213d33';ctx.beginPath();ctx.ellipse(x,y+5,6,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors[a.id%colors.length];ctx.beginPath();ctx.roundRect(x-4.5,y-2,9,10,3);ctx.fill();ctx.strokeStyle='#ffffff';ctx.lineWidth=.6;ctx.stroke();ctx.fillStyle='#b68158';ctx.beginPath();ctx.arc(x,y-4,4.7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#403e39';ctx.beginPath();ctx.arc(x,y-5.4,3.9,Math.PI,Math.PI*2);ctx.fill()}}
 if(hover&&onCell&&!mini){const moving=tool==='move'?s.objects.find(o=>o.id===selected):undefined;const o=moving?{...moving,...hover}:tool in OBJECTS?{id:uniqueObjectId(s,'preview'),kind:tool as Kind,x:hover.x,y:hover.y,rotation,existing:false}:null;if(o){const [w,h]=dims(o);ctx.globalAlpha=.55;renderObject(ctx,o,false,false);ctx.globalAlpha=1;ctx.strokeStyle=(moving?placementError(s,o):purchaseError(s,o))?'#ef4444':'#10b981';ctx.lineWidth=2;ctx.strokeRect(M+hover.x*C,M+hover.y*C,w*C,h*C)}else{ctx.strokeStyle='#10b981';ctx.lineWidth=2;ctx.strokeRect(M+hover.x*C,M+hover.y*C,C,C)}}
 if(playing&&!reduced)raf=requestAnimationFrame(draw);};draw(start);return()=>cancelAnimationFrame(raf);
 },[s,sim,result,revision,playing,speed,overlay,heatMax,hover,tool,rotation,selected,mini,logicalW,logicalH,!!onCell]);
 function locate(e:React.PointerEvent<HTMLCanvasElement>){const r=e.currentTarget.getBoundingClientRect();const x=Math.floor(((e.clientX-r.left)*logicalW/r.width-M)/C),y=Math.floor(((e.clientY-r.top)*logicalH/r.height-M)/C);return x>=0&&x<s.width&&y>=0&&y<s.height?{x,y}:null}
 return <canvas className={mini?'floor mini':'floor'} ref={ref} aria-label={onCell?"Interactive cafeteria floor plan. Use arrow keys to move the cursor, Enter to use the selected tool.":"Cafeteria floor plan"} tabIndex={onCell?0:undefined} onFocus={()=>{if(onCell){keyboardCell.current={x:Math.min(s.width-1,keyboardCell.current.x),y:Math.min(s.height-1,keyboardCell.current.y)};setHover(keyboardCell.current)}}} onBlur={()=>setHover(null)} onKeyDown={e=>{if(!onCell)return;const dirs:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(dirs[e.key]){e.preventDefault();const [dx,dy]=dirs[e.key],p=keyboardCell.current;keyboardCell.current={x:Math.max(0,Math.min(s.width-1,p.x+dx)),y:Math.max(0,Math.min(s.height-1,p.y+dy))};setHover(keyboardCell.current)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();onCell(keyboardCell.current)}}} style={{aspectRatio:logicalW+'/'+logicalH,cursor:onCell?tool==='delete'?'crosshair':'pointer':'default'}} onPointerMove={e=>{if(onCell)setHover(locate(e))}} onPointerLeave={()=>setHover(null)} onPointerDown={e=>{const p=locate(e);if(p){keyboardCell.current=p;onCell?.(p)}}}/>;
}
