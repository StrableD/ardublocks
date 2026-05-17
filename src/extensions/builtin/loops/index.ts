export { loops as generator } from './generator';
export { loopsToolbox as toolbox } from './toolbox';
import * as Blockly from 'blockly';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = Blockly.libraryBlocks.loops.blocks;
