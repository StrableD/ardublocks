import { ArduinoGenerator } from '@/frontend/blocks/generators/arduino';
import * as Blockly from 'blockly/core';

const doSetup = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const statements = generator.statementToCode(block, 'DO_SETUP');
    const code = `void setup() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['setup'] = code;
    return null;
};

const startLoop = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const statements = generator.statementToCode(block, 'LOOP_BODY');
    const code = `void loop() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['loop'] = code;
    return null;
};

export const events = {
    do_setup: doSetup,
    start_loop: startLoop
};
