import type {Policy} from './model';
export const POLICY_EXPLANATIONS:Record<Policy,string>={
 nearest:'Students pick the nearest counter, even if its line is long.',
 shortest:'Students favor the shortest line, using walking time to break close choices.',
 fastest:'Students pick the counter with the shortest estimated walk and service wait.',
 preference:'Students weigh food preference, walking time and counter workload.'
};

