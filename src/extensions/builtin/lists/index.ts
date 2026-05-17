export { listsToolbox as toolbox } from './toolbox';
export { lists as generator } from './generator';
import * as Blockly from 'blockly';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = Blockly.libraryBlocks.lists.blocks;
