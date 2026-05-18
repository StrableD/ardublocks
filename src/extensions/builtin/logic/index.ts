export { logic as generator } from './generator';
export { logicToolbox as toolbox } from './toolbox';
import { logic } from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = logic.blocks;
