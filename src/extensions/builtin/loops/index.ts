export { loops as generator } from './generator';
export { loopsToolbox as toolbox } from './toolbox';
import { loops }  from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = loops.blocks;
