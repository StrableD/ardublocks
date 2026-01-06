import * as Blockly from 'blockly/core';
import { ArduinoGenerator, Order } from '../../../generators/arduino';

const variablesGet = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    return [variable, Order.ATOMIC];
};

const variablesSet = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const variable = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'VALUE', Order.NONE) || '0';
    const code = `${variable} = ${value};\n`;
    return code;
};

export const variables = {
    variables_get: variablesGet,
    variables_set: variablesSet
};
