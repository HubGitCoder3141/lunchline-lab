import {Simulation,type Result} from './engine';
import {makeScenario,type Scenario} from './model';
export type Experiment={baseline:Result;current:Result;beforeMean:number;afterMean:number;verdict:string;trials:{seed:number;before:number;after:number}[]};
export function compare(s:Scenario,progress:(n:number,total:number)=>void=()=>{}):Experiment{
 const pairs=Array.from({length:5},(_,i)=>{const seed=42+i;const a=new Simulation({...makeScenario(),seed}).run();progress(i*2+1,10);const b=new Simulation({...s,seed}).run();progress(i*2+2,10);return {a,b,seed}});
 const trials=pairs.map(({a,b,seed})=>({seed,before:a.metrics.avgWait,after:b.metrics.avgWait}));
 const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length;
 const beforeMean=mean(trials.map(t=>t.before)),afterMean=mean(trials.map(t=>t.after));
 const sd=Math.sqrt(mean(trials.map(t=>(t.before-beforeMean)**2)));
 const better=beforeMean-afterMean>sd&&pairs.every(({a,b})=>b.metrics.measured>0&&b.metrics.avgWait<a.metrics.avgWait&&b.metrics.served>=a.metrics.served&&b.metrics.adequate>=a.metrics.adequate);
 return {baseline:pairs[0].a,current:pairs[0].b,beforeMean,afterMean,verdict:better?'Consistently shorter waits':'No clear improvement',trials};
}
