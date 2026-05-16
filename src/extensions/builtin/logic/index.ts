export { logic as generator } from './generator';
export { logicToolbox as toolbox } from './toolbox';
import { libraryBlocks } from 'blockly';
export const blocks: { [key: string]: any } = libraryBlocks.logic.blocks;
