import * as Blockly from 'blockly/core';
import { Order } from '../../../generators/arduino';

const digitalRead = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '0';
    const code = `digitalRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const digitalWrite = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '0';
    const value = generator.valueToCode(block, 'VALUE', Order.ATOMIC) || 'LOW';

    const code = `digitalWrite(${pin}, ${value});\n`;
    return [code, Order.UNARY_POSTFIX];
};

const pinMode = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '0';
    const mode = block.getFieldValue('MODE') || 'INPUT';
    const code = `pinMode(${pin}, ${mode});\n`;
    return [code, Order.UNARY_POSTFIX];
};

const analogRead = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || 'A0';
    const code = `analogRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const analogWrite = function (block: Blockly.Block, generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '0';
    const value = generator.valueToCode(block, 'VALUE', Order.ATOMIC) || '0';

    const code = `analogWrite(${pin}, ${value});\n`;
    return [code, Order.UNARY_POSTFIX];
};

export const io = {
    io_digital_read: digitalRead,
    io_digital_write: digitalWrite,
    io_pin_mode: pinMode,
    io_analog_read: analogRead,
    io_analog_write: analogWrite
};
