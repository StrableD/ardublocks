export { text as generator } from './generator';
export { textToolbox as toolbox } from './toolbox';
import * as Blockly from 'blockly';
export const blocks: { [key: string]: any } = Blockly.libraryBlocks.text.blocks;
