import * as Blockly from 'blockly/core';
import { Order } from '../../../generators/arduino';

const delay = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', Order.UNARY_POSTFIX) || '0';
    const code = `delay(${duration});\n`;
    return [code, Order.UNARY_POSTFIX];
};

const delayMicroseconds = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', Order.UNARY_POSTFIX) || '0';
    const code = `delayMicroseconds(${duration});\n`;
    return [code, Order.UNARY_POSTFIX];
};

const millis = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = `millis()`;
    return [code, Order.UNARY_POSTFIX];
};

const micros = function (_block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const code = `micros()`;
    return [code, Order.UNARY_POSTFIX];
};

export const time = {
    time_delay: delay,
    time_delay_microseconds: delayMicroseconds,
    time_millis: millis,
    time_micros: micros
};
