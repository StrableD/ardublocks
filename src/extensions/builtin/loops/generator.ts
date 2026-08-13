import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { LoopsNames } from './names';
import type { Block } from 'blockly';


// DISCUSSION: Should the edge case of a empty brach code be prefixed or not?
const controlsRepeatExt = function (block: Block, generator: ArduinoGenerator) {
    const times = generator.valueToCode(block, 'TIMES', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < int(${times}); count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsRepeat = function (block: Block, generator: ArduinoGenerator) {
    const times = block.getFieldValue('TIMES');
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (int count = 0; count < ${times}; count++) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsWhileUntil = function (block: Block, generator: ArduinoGenerator) {
    const mode = block.getFieldValue('MODE');
    const template = mode === 'UNTIL' ? 'do {\n%1} while (%2);\n' : 'while (%2) {\n%1}\n';
    const condition = generator.valueToCode(block, 'BOOL', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const code = template.replace('%1', generator.prefixLines(branch, generator.INDENT)).replace('%2', condition);
    return code;
};

const controlsFor = function (block: Block, generator: ArduinoGenerator) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    const from = generator.valueToCode(block, 'FROM', Order.NONE);
    const to = generator.valueToCode(block, 'TO', Order.NONE);
    const by = generator.valueToCode(block, 'BY', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const code = `for (${variable} = ${from}; ${variable} <= ${to}; ${variable} += ${by}) {\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsForEach = function (block: Block, generator: ArduinoGenerator) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    const list = generator.valueToCode(block, 'LIST', Order.NONE);
    const branch = generator.statementToCode(block, 'DO');
    const itemVar = generator.nameDB_ ? generator.nameDB_.getDistinctName('item', 'VARIABLE') : '_item';
    generator._includes['initializer_list'] = '#include <initializer_list>';
    const code = `for (auto ${itemVar} : ${list}) {\n${generator.INDENT}${variable} = ${itemVar};\n${generator.prefixLines(branch, generator.INDENT)}}\n`;
    return code;
};

const controlsFlowStatements = function (block: Block, _generator: ArduinoGenerator) {
    const flow = block.getFieldValue('FLOW');
    return flow === 'BREAK' ? 'break;\n' : 'continue;\n';
};

export const loops = {
    [LoopsNames.REPEAT_EXT]: controlsRepeatExt,
    [LoopsNames.REPEAT]: controlsRepeat,
    [LoopsNames.WHILE_UNTIL]: controlsWhileUntil,
    [LoopsNames.FOR]: controlsFor,
    [LoopsNames.FOR_EACH]: controlsForEach,
    [LoopsNames.FLOW_STATEMENTS]: controlsFlowStatements
};
