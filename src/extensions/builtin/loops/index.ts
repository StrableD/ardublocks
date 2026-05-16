export { loops as generator } from './generator';
export { loopsToolbox as toolbox } from './toolbox';
import * as Blockly from 'blockly';
export const blocks: { [key: string]: any } = Blockly.libraryBlocks.loops.blocks;
