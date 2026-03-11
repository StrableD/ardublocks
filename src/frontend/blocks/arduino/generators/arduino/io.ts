import * as Blockly from 'blockly/core';
import { Order } from '../../../generators/arduino';

const digitalRead = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const code = `digitalRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const digitalWrite = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const value = block.getFieldValue('VALUE') || '';

    const code = `digitalWrite(${pin}, ${value});\n`;
    return code;
};

const pinMode = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const mode = block.getFieldValue('MODE') || '';
    const code = `pinMode(${pin}, ${mode});\n`;
    return code;
};

const analogRead = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const code = `analogRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const analogWrite = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const value = block.getFieldValue('VALUE') || '';

    const code = `analogWrite(${pin}, ${value});\n`;
    return code;
};

export const io = {
    io_digital_read: digitalRead,
    io_digital_write: digitalWrite,
    io_pin_mode: pinMode,
    io_analog_read: analogRead,
    io_analog_write: analogWrite
};
