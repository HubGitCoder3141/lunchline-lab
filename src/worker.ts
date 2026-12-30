import {compare} from './experiment';
import type {Scenario} from './model';
self.onmessage=(e:MessageEvent<{scenario:Scenario}>)=>{try{const experiment=compare(e.data.scenario,(n,total)=>self.postMessage({type:'progress',n,total}));self.postMessage({type:'result',experiment})}catch(e){self.postMessage({type:'error',message:e instanceof Error?e.message:'Simulation failed'})}};
