import {useEffect,useRef,useState} from 'react';
import {dims,OBJECTS,key,type Scenario,type ObjectItem,type Point,type Kind,placementError,purchaseError,uniqueObjectId} from './model';
import {Navigation,layoutSeats,stationLanes} from './navigation';
import {occupiedOverflowSlots,type Simulation,type Result} from './engine';
export type Overlay='none'|'heat'|'queue'|'traffic'|'seats';
export type Tool='select'|'move'|'delete'|Kind;
const C=32,M=26;
type Props={scenario:Scenario;simulation?:Simulation|null;result?:Result|null;revision?:number;playing?:boolean;speed?:number;overlay?:Overlay;heatMax?:number;tool?:Tool;rotation?:0|90|180|270;selected?:string|null;onCell?:(p:Point)=>void;mini?:boolean};
const colors=['#2448B8','#FFD95A','#D93A2B','#1C1C1C'];
function rounded(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke()}}
function renderObject(ctx:CanvasRenderingContext2D,o:ObjectItem,selected:boolean,mini:boolean){
 const [w,h]=dims(o),x=M+o.x*C,y=M+o.y*C,W=w*C,H=h*C;
 ctx.save();ctx.translate(x,y);if(selected){ctx.strokeStyle='#2448B8';ctx.lineWidth=2;ctx.strokeRect(-3,-3,W+6,H+6);for(const [a,b] of [[-3,-3],[W+3,-3],[-3,H+3],[W+3,H+3]]){ctx.fillStyle='#fff';ctx.fillRect(a-3,b-3,6,6);ctx.strokeRect(a-3,b-3,6,6)}}
 if(o.kind==='station'){
 const vertical=o.rotation%180===90;ctx.save();if(vertical){ctx.translate(W,0);ctx.rotate(Math.PI/2)}const length=vertical?H:W;
 rounded(ctx,2,2,length-4,28,6,'#2448B8');
 for(let i=0;i<3;i++)rounded(ctx,8+i*(length-16)/3,7,(length-24)/3,18,3,['#FFD95A','#FFFFFF','#D93A2B'][i]);
 ctx.restore();
 }else if(o.kind==='table'){
 const vertical=o.rotation%180===90;ctx.save();if(vertical){ctx.translate(W,0);ctx.rotate(Math.PI/2)}const length=vertical?H:W;
 for(const sx of [9,length-23]){rounded(ctx,sx,-6,14,12,4,'#2448B8');rounded(ctx,sx,26,14,12,4,'#2448B8')}
 rounded(ctx,3,2,length-6,28,5,'#2448B8');rounded(ctx,7,5,length-14,22,3,'#ADC0FF');ctx.restore();
 }else if(o.kind==='entrance'||o.kind==='exit'){
 const isIn=o.kind==='entrance';rounded(ctx,1,1,W-2,H-2,5,isIn?'#FFD95A':'#2448B8');ctx.strokeStyle=isIn?'#1C1C1C':'#FFFFFF';ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();const cx=W/2,cy=H/2,d=isIn?1:-1;ctx.moveTo(cx,cy-7*d);ctx.lineTo(cx,cy+7*d);ctx.moveTo(cx-5,cy+2*d);ctx.lineTo(cx,cy+7*d);ctx.lineTo(cx+5,cy+2*d);ctx.stroke();
 }else if(o.kind==='wall'){
 rounded(ctx,1,1,W-2,H-2,3,'#1C1C1C');ctx.strokeStyle='#FFFFFF';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(2,H/2);ctx.lineTo(W-2,H/2);ctx.moveTo(W*.38,2);ctx.lineTo(W*.38,H/2);ctx.moveTo(W*.62,H/2);ctx.lineTo(W*.62,H-2);ctx.stroke();
 }else if(o.kind==='barrier'){
 ctx.strokeStyle='#FFD95A';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(5,H/2);ctx.lineTo(W-5,H/2);ctx.stroke();for(const x of [5,W-5]){ctx.fillStyle='#1C1C1C';ctx.beginPath();ctx.arc(x,H/2,5,0,Math.PI*2);ctx.fill()}
 }else{
 rounded(ctx,5,3,W-10,H-4,4,'#2448B8');rounded(ctx,3,3,W-6,6,2,'#1C1C1C');ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.moveTo(W/2-5,14);ctx.lineTo(W/2+5,14);ctx.lineTo(W/2+3,24);ctx.lineTo(W/2-3,24);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
export function FloorCanvas({scenario:s,simulation:sim,result,revision,playing=false,speed=1,overlay='none',heatMax,tool='select',rotation=0,selected,onCell,mini=false}:Props){
 const ref=useRef<HTMLCanvasElement>(null);const [hover,setHover]=useState<Point|null>(null);const keyboardCell=useRef<Point>({x:0,y:0});
 const logicalW=s.width*C+M*2,logicalH=s.height*C+M*2;
 useEffect(()=>{const canvas=ref.current;if(!canvas)return;const dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=logicalW*dpr;canvas.height=logicalH*dpr;const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
 const nav=new Navigation(s);const staticSeats=overlay==='seats'&&!sim?layoutSeats(s,nav):[];let raf=0;const start=performance.now();const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 const draw=(now:number)=>{
 ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,logicalW,logicalH);
 rounded(ctx,M-7,M-7,s.width*C+14,s.height*C+14,3,'#e5e5e5');rounded(ctx,M-3,M-3,s.width*C+6,s.height*C+6,1,'#FFFFFF','#1C1C1C');
 for(let y=0;y<s.height;y++)for(let x=0;x<s.width;x++){ctx.fillStyle=(x+y)%2?'#f5f5f5':'#FFFFFF';ctx.fillRect(M+x*C,M+y*C,C,C);ctx.strokeStyle='#dedede';ctx.lineWidth=.9;ctx.strokeRect(M+x*C,M+y*C,C,C)}
 const data=overlay==='heat'?(sim?.heat??result?.heat):overlay==='traffic'?(sim?.traffic??result?.traffic):null;
 if(data){const max=heatMax??Math.max(1,...data);data.forEach((v,i)=>{if(!v)return;const p=v/max;ctx.fillStyle='rgba('+ (overlay==='heat'?'217,58,43':'36,72,184')+','+Math.min(.78,Math.sqrt(p)*.8)+')';ctx.fillRect(M+i%s.width*C,M+Math.floor(i/s.width)*C,C,C)})}
 const lanes=sim?null:stationLanes(s,nav);const stations=sim?.stations??s.objects.filter(o=>o.kind==='station').map(o=>({object:o,cells:lanes?.get(o.id)??[],queue:[],overflowCells:[],active:-1}));
 if(overlay==='queue')for(const st of stations){for(const [i,c] of [...st.cells,...st.overflowCells.slice(0,occupiedOverflowSlots(st))].entries()){ctx.strokeStyle=i<st.cells.length?'#2448B8':'#D93A2B';ctx.setLineDash([4,3]);ctx.strokeRect(M+c%s.width*C+3,M+Math.floor(c/s.width)*C+3,C-6,C-6);ctx.setLineDash([]);ctx.fillStyle='#2448B8';ctx.font='10px sans-serif';ctx.fillText(String(i+1),M+c%s.width*C+6,M+Math.floor(c/s.width)*C+12)}}
 for(const o of s.objects)renderObject(ctx,o,selected===o.id,mini);
 stations.forEach((st,i)=>{if(mini)return;const [w]=dims(st.object);ctx.font='600 15px Segoe UI, sans-serif';ctx.textAlign='center';ctx.fillStyle='#1C1C1C';ctx.fillText('Counter '+(i+1),M+(st.object.x+w/2)*C,M+st.object.y*C-5)})
 if(overlay==='seats')for(const seat of sim?.seats??staticSeats){const x=M+(seat.cell%s.width+.5)*C,y=M+(Math.floor(seat.cell/s.width)+.5)*C;ctx.fillStyle=seat.agent<0?'#2448B8':'#FFD95A';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText(seat.agent<0?'+':'•',x,y+3)}
 if(sim&&!mini){const stack=new Map<number,number>();for(const a of sim.agents){if(a.cell<0||a.state==='pending'||a.state==='exited')continue;const n=stack.get(a.cell)??0;stack.set(a.cell,n+1);const theta=n*2.4+a.id*.17;const offset=n?Math.min(11,4+n*1.2):0;const alpha=playing&&!reduced&&a.prev>=0?Math.max(0,Math.min(1,(sim.time-a.movedAt+(now-start)*speed/1000)/.5)):1;const px=a.prev>=0?a.prev%s.width:a.cell%s.width,py=a.prev>=0?Math.floor(a.prev/s.width):Math.floor(a.cell/s.width);const x=M+(px+(a.cell%s.width-px)*alpha+.5)*C+Math.cos(theta)*offset,y=M+(py+(Math.floor(a.cell/s.width)-py)*alpha+.5)*C+Math.sin(theta)*offset;ctx.save();ctx.translate(x,y);ctx.scale(1.5,1.5);ctx.fillStyle='#1C1C1C22';ctx.beginPath();ctx.ellipse(0,5,6,3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=colors[a.id%colors.length];ctx.beginPath();ctx.roundRect(-4.5,-2,9,10,3);ctx.fill();ctx.strokeStyle='#1C1C1C';ctx.lineWidth=.8;ctx.stroke();ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(0,-4,4.7,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#1C1C1C';ctx.beginPath();ctx.arc(0,-5.4,3.9,Math.PI,Math.PI*2);ctx.fill();ctx.restore()}}
 if(hover&&onCell&&!mini){const moving=tool==='move'?s.objects.find(o=>o.id===selected):undefined;const o=moving?{...moving,...hover}:tool in OBJECTS?{id:uniqueObjectId(s,'preview'),kind:tool as Kind,x:hover.x,y:hover.y,rotation,existing:false}:null;if(o){const [w,h]=dims(o);ctx.globalAlpha=.55;renderObject(ctx,o,false,false);ctx.globalAlpha=1;ctx.strokeStyle=(moving?placementError(s,o):purchaseError(s,o))?'#D93A2B':'#2448B8';ctx.lineWidth=2;ctx.strokeRect(M+hover.x*C,M+hover.y*C,w*C,h*C)}else{ctx.strokeStyle='#2448B8';ctx.lineWidth=2;ctx.strokeRect(M+hover.x*C,M+hover.y*C,C,C)}}
 if(hover&&!mini){
 const item=s.objects.find(o=>{const [w,h]=dims(o);return hover.x>=o.x&&hover.x<o.x+w&&hover.y>=o.y&&hover.y<o.y+h});
 if(item){
 const [w,h]=dims(item),scale=logicalW/Math.max(1,canvas.getBoundingClientRect().width),font=Math.max(15,12*scale),pad=5*scale;
 const label=OBJECTS[item.kind].name;ctx.save();ctx.font='600 '+font+'px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const tw=ctx.measureText(label).width+pad*2,th=font+pad*2;
 const tx=Math.max(2,Math.min(logicalW-tw-2,M+(item.x+w/2)*C-tw/2));
 const above=M+item.y*C-th-pad;const ty=above>=1?above:Math.min(logicalH-th-1,M+(item.y+h)*C+pad);
 rounded(ctx,tx,ty,tw,th,5*scale,'#FFFFFF','#2448B8');ctx.fillStyle='#1C1C1C';ctx.fillText(label,tx+tw/2,ty+th/2);ctx.restore();
 }
 }
 if(playing&&!reduced)raf=requestAnimationFrame(draw);};draw(start);return()=>cancelAnimationFrame(raf);
 },[s,sim,result,revision,playing,speed,overlay,heatMax,hover,tool,rotation,selected,mini,logicalW,logicalH,!!onCell]);
 function locate(e:React.PointerEvent<HTMLCanvasElement>){const r=e.currentTarget.getBoundingClientRect();const x=Math.floor(((e.clientX-r.left)*logicalW/r.width-M)/C),y=Math.floor(((e.clientY-r.top)*logicalH/r.height-M)/C);return x>=0&&x<s.width&&y>=0&&y<s.height?{x,y}:null}
 return <canvas className={mini?'floor mini':'floor'} ref={ref} aria-label={onCell?"Interactive cafeteria floor plan. Use arrow keys to move the cursor, Enter to use the selected tool.":"Cafeteria floor plan"} tabIndex={onCell?0:undefined} onFocus={()=>{if(onCell){keyboardCell.current={x:Math.min(s.width-1,keyboardCell.current.x),y:Math.min(s.height-1,keyboardCell.current.y)};setHover(keyboardCell.current)}}} onBlur={()=>setHover(null)} onKeyDown={e=>{if(!onCell)return;const dirs:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(dirs[e.key]){e.preventDefault();const [dx,dy]=dirs[e.key],p=keyboardCell.current;keyboardCell.current={x:Math.max(0,Math.min(s.width-1,p.x+dx)),y:Math.max(0,Math.min(s.height-1,p.y+dy))};setHover(keyboardCell.current)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();onCell(keyboardCell.current)}}} style={{aspectRatio:logicalW+'/'+logicalH,cursor:onCell?tool==='delete'?'crosshair':'pointer':'default'}} onPointerMove={e=>{if(!mini)setHover(locate(e))}} onPointerLeave={e=>{if(e.pointerType!=='touch')setHover(null)}} onPointerDown={e=>{const p=locate(e);if(!mini)setHover(p);if(p){keyboardCell.current=p;onCell?.(p)}}}/>;
}
