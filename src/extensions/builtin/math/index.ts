export { math as generator } from './generator';
export { mathToolbox as toolbox } from './toolbox';
import { math } from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = math.blocks;
