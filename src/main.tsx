import React,{useMemo,useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Utensils,BookOpen,Play,RotateCcw,ArrowLeft,FlaskConical} from 'lucide-react';
import {DEFAULT,SEEDS,compare,queueMath,linePositions,simulate,type Config,type Comparison} from './dawson';
import './style.css';
import './dawson.css';
import {HowItWorks} from './how';
const fmt=(n:number)=>Math.round(n).toLocaleString();
const mins=(n:number)=>(n/60).toFixed(1)+' min';
function App(){
 const [c,setC]=useState<Config>({...DEFAULT}),[prediction,setPrediction]=useState(''),[result,setResult]=useState<Comparison|null>(null),[history,setHistory]=useState<{config:Config;prediction:string;wait:number;served:number;adequate:number}[]>([]),[page,setPage]=useState(location.hash==='#how'),[time,setTime]=useState(0),[playing,setPlaying]=useState(false);
 useEffect(()=>{const h=()=>setPage(location.hash==='#how');window.addEventListener('hashchange',h);return()=>window.removeEventListener('hashchange',h)},[]);
 useEffect(()=>{if(!playing)return;const t=setInterval(()=>setTime(v=>{if(v>=3600){setPlaying(false);return 3600}return Math.min(3600,v+30)}),100);return()=>clearInterval(t)},[playing]);
 const preview=useMemo(()=>simulate(c,SEEDS[0]),[c]);
 const update=<K extends keyof Config>(k:K,v:Config[K])=>{setC(s=>({...s,[k]:v}));setResult(null);setPlaying(false);setTime(0)};
 const run=()=>{const r=compare(c);setResult(r);setTime(0);setPlaying(true);setHistory(h=>[{config:{...c},prediction,wait:r.metrics[0].after,served:r.metrics[1].after,adequate:r.metrics[2].after},...h].slice(0,6))};
 const q=queueMath(c),active=preview.people.filter(p=>p.arrival<=time&&p.finish>time),xs=linePositions(c.layout);
 const labels=['Average queue wait','Students served','Enough time to eat'];
 return <div className="d-app"><header className="d-header"><div className="d-brand"><Utensils size={22}/> LunchLine Lab</div><nav><a href="#" className={!page?'d-active':''}>Experiment</a><a href="#how" className={page?'d-active':''}><BookOpen size={15}/> How it works</a></nav></header>
 {page?<HowItWorks/>:<main className="d-main"><section className="d-intro"><div><p className="d-kicker">DAWSON HIGH SCHOOL · EAGLE HOUR</p><h1>Less waiting. More lunch.</h1><p>Long lunch lines steal time from eating, relaxing, tutorials and clubs.</p></div><span className="d-tag">Dawson-inspired model</span></section>
 <div className="d-workspace"><section className="d-panel d-map"><div className="d-panel-head"><div><h2>Cafeteria experiment</h2><p>Illustrative layout · one reproducible seed</p></div><strong>{Math.floor(time/60)}:00 / 60:00</strong></div>
 <div className="d-floor" role="img" aria-label="Illustrative cafeteria with four serving lines, indoor tables and outside seating">
 <div className="d-entry" style={{left:c.layout==='spread'?'48%':'6%'}}>ENTRY</div>
 {xs.map((x,i)=>{const queue=active.filter(p=>p.line===i&&p.join<=time&&p.start>time),busy=active.some(p=>p.line===i&&p.start<=time&&p.finish>time);return <div key={i} className={'d-line '+(i>=c.lines?'closed':'')} style={{left:(x+1)/30*100+'%'}}><div className="d-counter"><Utensils size={16}/> {i+1}</div><div className="d-queue">{Array.from({length:Math.min(24,queue.length)},(_,j)=><span key={j} className="d-dot"/>)}</div><b>{i>=c.lines?'Closed':queue.length+' waiting'}{busy?' · serving':''}</b></div>})}
 <div className="d-table-zone"><span>INDOOR SEATING · ASSUMED 100</span><div className="d-tables">{Array.from({length:25},(_,i)=><i key={i}/>)}</div></div>
 <div className={'d-outside '+(!c.outside?'closed':'')}> {c.outside?'Permitted outside seating (modeled)':'Outside seating unavailable'}</div></div>
 <div className="d-play"><button className="d-btn" disabled={!result} onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play example'}</button><input aria-label="Example timeline" type="range" min="0" max="3600" step="30" value={time} onChange={e=>{setPlaying(false);setTime(+e.target.value)}} disabled={!result}/><span>Queue dots capped at 24 per line; labels show all.</span></div></section>
 <section className="d-panel d-controls"><h2>Change an input</h2><p>Try an idea, then compare with a fixed baseline.</p><div className="d-fields">
 <label>Lunch buyers <select value={c.buyers} onChange={e=>update('buyers',+e.target.value)}>{[200,400,600].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Open serving lines <select value={c.lines} onChange={e=>update('lines',+e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
 <label>Mean serving time <select value={c.service} onChange={e=>update('service',+e.target.value)}>{[10,20,30].map(n=><option key={n} value={n}>{n} seconds</option>)}</select></label>
 <label>Arrival peak window <select value={c.peak} onChange={e=>update('peak',+e.target.value)}><option value={5}>5 minutes</option><option value={10}>10 minutes</option></select></label>
 <label>A / B arrival split <select value={c.split} onChange={e=>update('split',+e.target.value)}>{[100,75,50,25,0].map(n=><option key={n} value={n}>{n}% / {100-n}%</option>)}</select></label>
 <label>Counter layout <select value={c.layout} onChange={e=>update('layout',e.target.value as Config['layout'])}><option value="clustered">Grouped counters</option><option value="spread">Spread counters</option></select></label>
 <label className="d-check"><input type="checkbox" checked={c.outside} onChange={e=>update('outside',e.target.checked)}/> Allow outside seating</label></div>
 <label className="d-predict">Predict the change<select value={prediction} onChange={e=>setPrediction(e.target.value)}><option value="">Choose your prediction</option><option>Shorter waits</option><option>About the same</option><option>Longer waits</option></select></label>
 <button className="d-btn primary" disabled={!prediction} onClick={run}><Play size={16}/> Run experiment</button><button className="d-reset" onClick={()=>{setC({...DEFAULT});setPrediction('');setResult(null);setTime(0);setPlaying(false)}}><RotateCcw size={14}/> Reset inputs</button></section></div>
 <section className="d-results"><h2>Compare with baseline</h2><p>Same buyer count · 4 lines · 20 s mean service · 5 min rush · all A · grouped counters · outside allowed</p><div className="d-stat-grid">{labels.map((l,i)=>{const m=result?.metrics[i],format=i===0?mins:fmt;return <article className="d-panel d-stat" key={l}><span>{l}</span><strong>{m?format(m.after):'—'}</strong><small>{m?'Baseline: '+format(m.before):'Run to see results'}</small>{m&&<span className="d-delta">{m.clear?(m.delta>0?'+':'')+(i===0?(m.delta/60).toFixed(1)+' min':m.delta.toFixed(1))+' vs baseline':'Within modeled variation'}</span>}</article>})}</div>
 {result&&<details className="d-panel d-detail"><summary>Technical comparison · {SEEDS.length} paired seeds</summary><p>Paired 95% t intervals (exploratory, not real-world confidence). A change is distinguishable only if its interval excludes zero. Wait excludes walking and buyers not yet started; compare coverage too.</p><table><thead><tr><th>Metric</th><th>Difference interval</th></tr></thead><tbody>{result.metrics.map((m,i)=><tr key={m.key}><td>{labels[i]}</td><td>{(m.low/(i===0?60:1)).toFixed(2)} to {(m.high/(i===0?60:1)).toFixed(2)} {i===0?'min':'students'}</td></tr>)}</tbody></table><p>Largest-wave average arrival rate: {q.lambda.toFixed(1)}/min; service per line: {q.mu.toFixed(1)}/min; offered load: {q.load.toFixed(2)}. Seed 42 measured waits: {result.after[0].measured}/{c.buyers}.</p></details>}</section>
 <details className="d-panel d-detail"><summary>Assumptions</summary><p>Not Dawson's actual floor plan or measured school operations. Four lines, shared hour, two 30-minute activity blocks and start rush are observed; buyers, serving speeds, split, layout distances, indoor capacity and group/crowd coefficients are hypothetical. The reported ~10-minute personal wait is context, not calibration. Outside capacity is assumed unlimited when enabled; no abandonment or crowd collision physics is modeled.</p><a href="#how">Sources and model details</a></details>
 <details className="d-panel d-detail"><summary>Experiment history ({history.length})</summary>{history.length?history.map((h,i)=><p key={i}>{h.config.buyers} buyers · {h.config.lines} lines · {h.config.service}s · {h.config.peak}min · {h.config.split}% A · {h.config.layout} · {h.config.outside?'outside':'inside'} — {h.prediction}: {mins(h.wait)}, {fmt(h.served)} served, {fmt(h.adequate)} with time</p>):<p>No experiments yet.</p>}</details></main>}
 <footer className="d-footer">LunchLine Lab · Cosmo Hacks 2026 · Simulated estimates, not school measurements.</footer></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
