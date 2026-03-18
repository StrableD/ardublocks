import * as Blockly from 'blockly/core';
import { events } from './common/events/blocks';
import { procedures } from './common/procedures/blocks';
import { io } from './arduino/io/blocks';

const blocksForLanguage: { [key: string]: (typeof Blockly.Blocks)[] } = {
    arduino: [io]
};

export function defineBlocks(language?: string) {
    const blocks = Object.assign({}, events, procedures);
    if (language && language in blocksForLanguage && blocksForLanguage[language].length > 0) {
        Object.assign(blocks, ...blocksForLanguage[language]);
    }
    Blockly.common.defineBlocks(blocks);
}
