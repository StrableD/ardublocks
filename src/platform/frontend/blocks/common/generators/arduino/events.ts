import { Generators } from '@/platform/frontend/blocks';
import * as Blockly from 'blockly/core';
import { Names } from '@/platform/frontend/blocks/names';

const doSetup = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const statements = generator.statementToCode(block, 'DO_SETUP');
    const code = `void setup() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['setup'] = code;
    return null;
};

const startLoop = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const statements = generator.statementToCode(block, 'LOOP_BODY');
    const code = `void loop() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['loop'] = code;
    return null;
};

export const events = {
    [Names.Common.Events.SETUP]: doSetup,
    [Names.Common.Events.LOOP]: startLoop
};
