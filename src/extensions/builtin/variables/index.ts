export { variables as generator } from './generator';
export { variablesToolbox as toolbox } from './toolbox';
import { variables } from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = variables.blocks;
