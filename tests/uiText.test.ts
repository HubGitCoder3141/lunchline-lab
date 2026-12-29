import {expect,it} from 'vitest';
import {copy,makeScenario} from '../src/model';
import {POLICY_EXPLANATIONS,recommendationDetails,mainProblem} from '../src/uiText';

it('preserves the default and explains all counter selection rules',()=>{
 expect(makeScenario().policy).toBe('nearest');
 expect(POLICY_EXPLANATIONS.nearest).toContain('even if its line is long');
 expect(Object.keys(POLICY_EXPLANATIONS)).toHaveLength(4);
});
it('itemizes actual selection, timing, added objects and rotation with additional costs',()=>{
 const before=makeScenario(),after=copy(before);
 after.policy='fastest';after.arrival='uniform';after.window=5;
 after.objects.push({id:'new-counter',kind:'station',x:22,y:4,rotation:0,existing:false},{id:'new-table-1',kind:'table',x:26,y:4,rotation:0,existing:false},{id:'new-table-2',kind:'table',x:22,y:5,rotation:0,existing:false});
 after.spent=1900;after.objects.find(o=>o.kind==='station')!.rotation=90;
 const rows=recommendationDetails(before,after);
 expect(rows.map(r=>r.cost)).toEqual([0,0,1500,400,0]);
 expect(rows.map(r=>r.label)).toEqual(['Selection rule: Nearest counter → Fastest estimated service','Arrival timing: Lunch rush (5 min window) → Staggered (5 min window)','Layout: add 1 serving counter','Layout: add 2 dining tables','Layout: rotate Counter 1 from 0° to 90°']);
 expect(rows.reduce((sum,r)=>sum+r.cost,0)).toBe(after.spent-before.spent);
 expect(recommendationDetails(before,before)).toEqual([]);
});

it('explains one main problem and prioritizes uneven counter demand in the default scenario',()=>{
 const issues=[{title:'Serving capacity pressure',detail:'',severity:'high' as const},{title:'Uneven counter demand',detail:'',severity:'high' as const}];
 expect(mainProblem(issues,'nearest',1800)).toBe('Students crowd the closest counter while other counters have shorter lines.');
 expect(mainProblem(issues,'fastest',1800)).toBe('Some counters have much longer lines than others.');
 expect(mainProblem([], 'nearest',0)).toBe('Run lunch to see what is slowing students down.');
 expect(mainProblem([], 'nearest',1800)).toBe('No major problem has been found so far.');
});
