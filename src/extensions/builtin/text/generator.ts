import type { Block } from 'blockly';
import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { BlockWithReturn } from '@/features'
import { TextNames } from './names';

const textText = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const code = generator.quote(block.getFieldValue('TEXT'));
    return [code, Order.ATOMIC];
};

const textJoin = function (_block: Block, _generator: ArduinoGenerator) {
    // TODO: Implement text join for Arduino
    return null;
};

const textAppend = function (block: Block, generator: ArduinoGenerator) {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'TEXT', Order.NONE);
    const code = `${varName} += ${value};\n`;
    return code;
};

const textLength = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const code = `${value}.length()`;
    return [code, Order.UNARY_POSTFIX];
};

const textIsEmpty = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const code = `(${value}.length() == 0)`;
    return [code, Order.EQUALITY];
};

const textIndexOf = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const substring = generator.valueToCode(block, 'FIND', Order.NONE);
    const mode = block.getFieldValue('END') === 'FIRST' ? 'indexOf' : 'lastIndexOf';
    const code = `${value}.${mode}(${substring})`;
    return [code, Order.UNARY_POSTFIX];
};

const textCharAt = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const where = block.getFieldValue('WHERE') || 'FROM_START';
    const textOrder = where === 'RANDOM' ? Order.NONE : Order.UNARY_POSTFIX;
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
            const index = generator.valueToCode(block, 'AT', Order.NONE);
            code = `${text}.charAt(${index} - 1)`;
            break;
        }
        case 'FROM_END': {
            const index = generator.valueToCode(block, 'AT', Order.NONE);
            code = `${text}.charAt(${text}.length() - ${index})`;
            break;
        }
        case 'RANDOM':
            code = `${text}.charAt(random(0, ${text}.length()))`;
            break;
        default:
            throw Error('Unhandled option (text_charAt).');
    }
    return [code, Order.UNARY_POSTFIX];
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
