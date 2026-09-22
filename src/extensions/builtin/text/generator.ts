import type { Block } from 'blockly';
import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { BlockWithReturn, ForBlock } from '@/features';
import { TextNames } from './names';

/**
 * Type definition for a text join block with dynamic mutator item count.
 */
type TextJoinBlock = Block & {
    itemCount_?: number;
};

/**
 * Generates Arduino C++ code for a string literal.
 *
 * @param block - The Blockly block containing the text literal field.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the quoted string literal and {@link Order.ATOMIC}.
 */
const textText = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const code = generator.quote(block.getFieldValue('TEXT'));
    return [code, Order.ATOMIC];
};

/**
 * Generates Arduino C++ code for concatenating multiple text elements.
 *
 * Converts each dynamic input (`ADD0`, `ADD1`, ...) into an Arduino `String(...)` expression.
 * Unconnected inputs fall back to an empty string literal `""`.
 *
 * - When `itemCount` is 0, returns `String("")` with {@link Order.UNARY_POSTFIX}.
 * - When `itemCount` is 1, returns `String(...)` with {@link Order.UNARY_POSTFIX}.
 * - When `itemCount` > 1, returns `String(...) + String(...) + ...` with {@link Order.ADDITIVE}.
 *
 * @param block - The Blockly block representing the text join operation.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the generated C++ concatenation code and its operator precedence {@link Order}.
 */
const textJoin = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const itemCount = (block as TextJoinBlock).itemCount_ ?? 0;
    if (itemCount === 0) {
        return ['String("")', Order.UNARY_POSTFIX];
    }

    const elements = Array.from({ length: itemCount }, (_, index) => {
        const elementCode = generator.valueToCode(block, `ADD${index}`, Order.NONE) || '""';
        return `String(${elementCode})`;
    });

    const code = elements.join(' + ');
    const order = itemCount === 1 ? Order.UNARY_POSTFIX : Order.ADDITIVE;
    return [code, order];
};

/**
 * Generates Arduino C++ code for appending text to a string variable.
 *
 * @param block - The Blockly block representing the text append statement.
 * @param generator - The Arduino code generator instance.
 * @returns A string statement that appends the text expression to the variable using `+=`.
 */
const textAppend = function (block: Block, generator: ArduinoGenerator): string {
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    const value = generator.valueToCode(block, 'TEXT', Order.NONE);
    return `${varName} += ${value};\n`;
};

/**
 * Generates Arduino C++ code for retrieving the length of a string.
 *
 * @param block - The Blockly block representing the text length operation.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the length expression (`.length()`) and {@link Order.UNARY_POSTFIX}.
 */
const textLength = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const code = `${value}.length()`;
    return [code, Order.UNARY_POSTFIX];
};

/**
 * Generates Arduino C++ code for checking if a string is empty (`.length() == 0`).
 *
 * @param block - The Blockly block representing the is-empty check.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the equality comparison expression and {@link Order.EQUALITY}.
 */
const textIsEmpty = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const code = `(${value}.length() == 0)`;
    return [code, Order.EQUALITY];
};

/**
 * Generates Arduino C++ code for finding the first or last index of a substring.
 *
 * @param block - The Blockly block representing the text indexOf operation.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the method call (`.indexOf(...)` or `.lastIndexOf(...)`) and {@link Order.UNARY_POSTFIX}.
 */
const textIndexOf = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const value = generator.valueToCode(block, 'VALUE', Order.NONE);
    const substring = generator.valueToCode(block, 'FIND', Order.NONE);
    const method = block.getFieldValue('END') === 'FIRST' ? 'indexOf' : 'lastIndexOf';
    const code = `${value}.${method}(${substring})`;
    return [code, Order.UNARY_POSTFIX];
};

/**
 * Generates Arduino C++ code for getting a character at a specific position in a string.
 *
 * @param block - The Blockly block representing the charAt operation.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple containing the character access expression (`.charAt(...)`) and {@link Order.UNARY_POSTFIX}.
 */
const textCharAt = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const where = block.getFieldValue('WHERE') || 'FROM_START';
    const textOrder = where === 'RANDOM' ? Order.NONE : Order.UNARY_POSTFIX;
    const text = generator.valueToCode(block, 'VALUE', textOrder);
    let code: string;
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

/**
 * Block generator handlers for text-related blocks in Arduino C++.
 */
export const text = {
    [TextNames.TEXT]: textText,
    [TextNames.JOIN]: textJoin,
    [TextNames.APPEND]: textAppend,
    [TextNames.LENGTH]: textLength,
    [TextNames.IS_EMPTY]: textIsEmpty,
    [TextNames.INDEX_OF]: textIndexOf,
    [TextNames.CHAR_AT]: textCharAt
} satisfies ForBlock;

