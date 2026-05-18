export { text as generator } from './generator';
export { textToolbox as toolbox } from './toolbox';
import { texts } from 'blockly/blocks';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const blocks: { [key: string]: any } = texts.blocks;
