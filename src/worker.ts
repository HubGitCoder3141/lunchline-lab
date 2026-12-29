import {Simulation} from './engine';
import {optimize} from './optimizer';
import type {Scenario} from './model';
self.onmessage=(e:MessageEvent<{type:'run'|'optimize';scenario:Scenario;limit?:number;allowSchedule?:boolean;allowBuild?:boolean}>)=>{try{const {type,scenario,limit,allowSchedule,allowBuild}=e.data;if(type==='run'){const result=new Simulation(scenario).run();self.postMessage({type:'result',result})}else{const result=optimize(scenario,limit,allowSchedule,allowBuild,(n,total)=>self.postMessage({type:'progress',n,total}));self.postMessage({type:'optimized',result})}}catch(e){self.postMessage({type:'error',message:e instanceof Error?e.message:'Simulation failed'})}};
