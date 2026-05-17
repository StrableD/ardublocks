export { math as generator } from './generator';
export { mathToolbox as toolbox } from './toolbox';
import * as Blockly from 'blockly';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = Blockly.libraryBlocks.math.blocks;
