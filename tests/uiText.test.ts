import {expect,it} from 'vitest';
import {copy,makeScenario} from '../src/model';
import {POLICY_EXPLANATIONS} from '../src/uiText';

it('preserves the default and explains all counter selection rules',()=>{
 expect(makeScenario().policy).toBe('fastest');
 expect(POLICY_EXPLANATIONS.nearest).toContain('even if its line is long');
 expect(Object.keys(POLICY_EXPLANATIONS)).toHaveLength(4);
});
