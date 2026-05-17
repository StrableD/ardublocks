export { logic as generator } from './generator';
export { logicToolbox as toolbox } from './toolbox';
import { libraryBlocks } from 'blockly';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = libraryBlocks.logic.blocks;
