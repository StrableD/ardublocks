import * as Blockly from 'blockly/core';
import { ArduinoGenerator, Order } from '../../../../generators/arduino';

const textText = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const code = generator.quote_(block.getFieldValue('TEXT'));
    return [code, Order.ATOMIC];
}

const textJoin = function (_block: Blockly.Block, _generator: ArduinoGenerator) {
    // TODO: Implement text join for Arduino
}

const textAppend = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'TEXT', Order.NONE) || "''";
    const code = `${varName} += ${value};\n`;
    return [code, Order.ASSIGNMENT];
}

const textLength = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE) || "''";
    const code = `${value}.length()`;
    return [code, Order.UNARY_POSTFIX];
}

const textIsEmpty = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE) || "''";
    const code = `(${value}.length() == 0)`;
    return [code, Order.EQUALITY];
}

const textIndexOf = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE) || "''";
    const substring = generator.valueToCode(block, 'FIND', Order.NONE) || "''";
    const mode = block.getFieldValue('END') === 'FIRST' ? 'indexOf' : 'lastIndexOf';
    const code = `${value}.${mode}(${substring})`;
    return [code, Order.UNARY_POSTFIX];
}

const textCharAt = function (block: Blockly.Block, generator: ArduinoGenerator) {
    const where = block.getFieldValue('WHERE') || 'FROM_START';
    const textOrder = where === 'RANDOM' ? Order.NONE : Order.UNARY_POSTFIX;
    const text = generator.valueToCode(block, 'VALUE', textOrder) || "''";
    switch (where) {
        case 'FIRST':
            var code = `${text}.charAt(0)`;
            break;
        case 'LAST':
            var code = `${text}.charAt(${text}.length() - 1)`;
            break;
        case 'FROM_START': {
            const index = generator.valueToCode(block, 'AT', Order.NONE) || '1';
            var code = `${text}.charAt(${index} - 1)`;
            break;
        }
        case 'FROM_END': {
            const index = generator.valueToCode(block, 'AT', Order.NONE) || '1';
            var code = `${text}.charAt(${text}.length() - ${index})`;
        break;
        }
        case 'RANDOM':
            var code = `${text}.charAt(random(0, ${text}.length()))`;
            break;
        default:
            throw Error('Unhandled option (text_charAt).');
    }
    return [code, Order.UNARY_POSTFIX];
}

export const text = {
    'text': textText,
    'text_join': textJoin,
    'text_append': textAppend,
    'text_length': textLength,
    'text_isEmpty': textIsEmpty,
    'text_indexOf': textIndexOf,
    'text_charAt': textCharAt,
}
