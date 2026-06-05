import { variables } from './generator';
import { VariablesNames } from './names';

export const variablesDynamic = {
    [VariablesNames.DYNAMIC_GET]: variables[VariablesNames.GET],
    [VariablesNames.DYNAMIC_SET]: variables[VariablesNames.SET]
};
