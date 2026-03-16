import * as Blockly from 'blockly/core';
import { GeneratorOrder } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names';

const delay = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', GeneratorOrder.Arduino.UNARY_POSTFIX) || '0';
    const code = `delay(${duration});\n`;
    return code;
};

const delayMicroseconds = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', GeneratorOrder.Arduino.UNARY_POSTFIX) || '0';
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
    [Names.Arduino.Time.DELAY]: delay,
    [Names.Arduino.Time.DELAY_MICROSECONDS]: delayMicroseconds,
    [Names.Arduino.Time.MILLIS]: millis,
    [Names.Arduino.Time.MICROS]: micros
};
