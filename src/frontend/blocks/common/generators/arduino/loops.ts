import * as Blockly from 'blockly/core';
import { Generators, GeneratorOrder } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names';


// DISCUSSION: Should the edge case of a empty brach code be prefixed or not?
const controlsRepeatExt = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const times = generator.valueToCode(block, 'TIMES', GeneratorOrder.Arduino.NONE) || '0';
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < int(${times}); count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsRepeat = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const times = block.getFieldValue('TIMES') || '0';
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < ${times}; count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsWhileUntil = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const mode = block.getFieldValue('MODE');
    const template = mode === 'UNTIL' ? 'do {\n%1} while (%2);\n' : 'while (%2) {\n%1}\n';
    const condition = generator.valueToCode(block, 'BOOL', GeneratorOrder.Arduino.NONE) || 'false';
    const branch = generator.statementToCode(block, 'DO');
    const code = template.replace('%1', generator.prefixLines(branch, generator.INDENT)).replace('%2', condition);
    return code;
};

const controlsFor = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    const from = generator.valueToCode(block, 'FROM', GeneratorOrder.Arduino.NONE) || '0';
    const to = generator.valueToCode(block, 'TO', GeneratorOrder.Arduino.NONE) || '0';
    const by = generator.valueToCode(block, 'BY', GeneratorOrder.Arduino.NONE) || '1';
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int ${variable} = ${from}; ${variable} <= ${to}; ${variable} += ${by}) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsForEach = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    const list = generator.valueToCode(block, 'LIST', GeneratorOrder.Arduino.NONE) || '[]';
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (auto ${variable} : ${list}) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`; // TODO: check if that works
    return code;
};

const controlsFlowStatements = function (block: Blockly.Block, _generator: typeof Generators.Arduino) {
    const flow = block.getFieldValue('FLOW');
    return flow === 'BREAK' ? 'break;\n' : 'continue;\n';
};

export const loops = {
    [Names.Common.Loops.REPEAT_EXT]: controlsRepeatExt,
    [Names.Common.Loops.REPEAT]: controlsRepeat,
    [Names.Common.Loops.WHILE_UNTIL]: controlsWhileUntil,
    [Names.Common.Loops.FOR]: controlsFor,
    [Names.Common.Loops.FOR_EACH]: controlsForEach,
    [Names.Common.Loops.FLOW_STATEMENTS]: controlsFlowStatements
};
