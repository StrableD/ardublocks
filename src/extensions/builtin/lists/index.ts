export { listsToolbox as toolbox } from './toolbox';
export { lists as generator } from './generator';
import { lists } from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = lists.blocks;
