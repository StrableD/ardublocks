import * as Blockly from 'blockly/core';

const doSetup = function (
    block: Blockly.Block,
    generator: Blockly.CodeGenerator,
) {
    const statements = generator.statementToCode(block, 'DO_SETUP');
    const code = `void setup() {\n${generator.prefixLines(statements, generator.INDENT)}\n}\n`;
    return code;
}

const startLoop = function (
    block: Blockly.Block,
    generator: Blockly.CodeGenerator,
) {
    const statements = generator.statementToCode(block, 'LOOP_BODY');
    const code = `void loop() {\n${generator.prefixLines(statements, generator.INDENT)}\n}\n`;
    return code;
}

export const events = {
    'do_setup': doSetup,
    'start_loop': startLoop,
}