import * as Blockly from 'blockly/core';
import { GeneratorOrder } from '@/platform/frontend/blocks';
import { TimeNames } from './names';

const delay = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', GeneratorOrder.Arduino.UNARY_POSTFIX);
    const code = `delay(${duration});\n`;
    return code;
};

const delayMicroseconds = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', GeneratorOrder.Arduino.UNARY_POSTFIX);
    const code = `delayMicroseconds(${duration});\n`;
    return code;
};

const millis = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = `millis()`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const micros = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = `micros()`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

export const time = {
    [TimeNames.DELAY]: delay,
    [TimeNames.DELAY_MICROSECONDS]: delayMicroseconds,
    [TimeNames.MILLIS]: millis,
    [TimeNames.MICROS]: micros
};
