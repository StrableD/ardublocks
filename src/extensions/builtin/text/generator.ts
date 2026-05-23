import * as Blockly from 'blockly/core';
import { Generators, GeneratorOrder } from '@/platform/frontend/blocks';
import { TextNames } from './names';

const textText = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const code = generator.quote(block.getFieldValue('TEXT'));
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const textJoin = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    // TODO: Implement text join for Arduino
};

const textAppend = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'TEXT', GeneratorOrder.Arduino.NONE);
    const code = `${varName} += ${value};\n`;
    return code;
};

const textLength = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const value = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    const code = `${value}.length()`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const textIsEmpty = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const value = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    const code = `(${value}.length() == 0)`;
    return [code, GeneratorOrder.Arduino.EQUALITY];
};

const textIndexOf = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const value = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    const substring = generator.valueToCode(block, 'FIND', GeneratorOrder.Arduino.NONE);
    const mode = block.getFieldValue('END') === 'FIRST' ? 'indexOf' : 'lastIndexOf';
    const code = `${value}.${mode}(${substring})`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const textCharAt = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const where = block.getFieldValue('WHERE') || 'FROM_START';
    const textOrder = where === 'RANDOM' ? GeneratorOrder.Arduino.NONE : GeneratorOrder.Arduino.UNARY_POSTFIX;
    const text = generator.valueToCode(block, 'VALUE', textOrder);
    let code;
    switch (where) {
        case 'FIRST':
            code = `${text}.charAt(0)`;
            break;
        case 'LAST':
            code = `${text}.charAt(${text}.length() - 1)`;
            break;
        case 'FROM_START': {
            const index = generator.valueToCode(block, 'AT', GeneratorOrder.Arduino.NONE);
            code = `${text}.charAt(${index} - 1)`;
            break;
        }
        case 'FROM_END': {
            const index = generator.valueToCode(block, 'AT', GeneratorOrder.Arduino.NONE);
            code = `${text}.charAt(${text}.length() - ${index})`;
            break;
        }
        case 'RANDOM':
            code = `${text}.charAt(random(0, ${text}.length()))`;
            break;
        default:
            throw Error('Unhandled option (text_charAt).');
    }
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

export const text = {
    [TextNames.TEXT]: textText,
    [TextNames.JOIN]: textJoin,
    [TextNames.APPEND]: textAppend,
    [TextNames.LENGTH]: textLength,
    [TextNames.IS_EMPTY]: textIsEmpty,
    [TextNames.INDEX_OF]: textIndexOf,
    [TextNames.CHAR_AT]: textCharAt
};
