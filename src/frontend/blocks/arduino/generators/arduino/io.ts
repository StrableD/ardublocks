import * as Blockly from 'blockly/core';
import { GeneratorOrder } from '@/frontend/blocks';
import { Names } from '@/frontend/blocks/names';

const digitalRead = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const code = `digitalRead(${pin})`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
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
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const analogWrite = function (block: Blockly.Block, _generator: Blockly.CodeGenerator) {
    const pin = block.getFieldValue('PIN') || '';
    const value = block.getFieldValue('VALUE') || '';

    const code = `analogWrite(${pin}, ${value});\n`;
    return code;
};

export const io = {
    [Names.Arduino.IO.DIGITAL_READ]: digitalRead,
    [Names.Arduino.IO.DIGITAL_WRITE]: digitalWrite,
    [Names.Arduino.IO.PIN_MODE]: pinMode,
    [Names.Arduino.IO.ANALOG_READ]: analogRead,
    [Names.Arduino.IO.ANALOG_WRITE]: analogWrite
};
