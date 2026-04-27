import * as Blockly from 'blockly/core';
import { GeneratorOrder, Generators } from '@/platform/frontend/blocks';
import { Names } from '@/platform/frontend/blocks/names';

const mathNumber = function (block: Blockly.Block, _generator: typeof Generators.Arduino) {
    const code = Number(block.getFieldValue('NUM')).toString();
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const mathArithmetic = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const OPERATORS: { [key: string]: [string, GeneratorOrder<'Arduino'>] } = {
        ADD: [' + ', GeneratorOrder.Arduino.ADDITIVE],
        MINUS: [' - ', GeneratorOrder.Arduino.ADDITIVE],
        MULTIPLY: [' * ', GeneratorOrder.Arduino.MULTIPLICATIVE],
        DIVIDE: [' / ', GeneratorOrder.Arduino.MULTIPLICATIVE]
    };
    const argument0 = generator.valueToCode(block, 'A', GeneratorOrder.Arduino.NONE);
    const argument1 = generator.valueToCode(block, 'B', GeneratorOrder.Arduino.NONE);
    const operator = block.getFieldValue('OP');
    if (operator == 'POWER') {
        const code = `pow(${argument0}, ${argument1})`;
        return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
    }
    const [operatorSymbol, order] = OPERATORS[operator];
    const code = `${argument0} ${operatorSymbol} ${argument1}`;
    return [code, order];
};

const mathSingle = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const OPERATORS: { [key: string]: [string, GeneratorOrder<'Arduino'>] } = {
        ROOT: ['sqrt($0)', GeneratorOrder.Arduino.UNARY_POSTFIX],
        ABS: ['abs($0)', GeneratorOrder.Arduino.UNARY_POSTFIX],
        NEG: ['-$0', GeneratorOrder.Arduino.UNARY_PREFIX],
        LN: ['log($0)', GeneratorOrder.Arduino.UNARY_POSTFIX],
        LOG10: ['log10($0)', GeneratorOrder.Arduino.UNARY_POSTFIX],
        EXP: ['exp($0)', GeneratorOrder.Arduino.UNARY_POSTFIX],
        POW10: ['pow(10, $0)', GeneratorOrder.Arduino.UNARY_POSTFIX]
    };
    const argument = generator.valueToCode(block, 'NUM', GeneratorOrder.Arduino.NONE);
    const operator = block.getFieldValue('OP');
    const [template, order] = OPERATORS[operator];
    const code = template.replace('$0', argument);
    if (operator in ['LN', 'LOG10', 'EXP']) {
        generator._includes['math.h'] = '#include <math.h>';
    }
    return [code, order];
};

const mathTrig = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const OPERATORS: { [key: string]: [string, GeneratorOrder<'Arduino'>] } = {
        SIN: ['sin', GeneratorOrder.Arduino.UNARY_POSTFIX],
        COS: ['cos', GeneratorOrder.Arduino.UNARY_POSTFIX],
        TAN: ['tan', GeneratorOrder.Arduino.UNARY_POSTFIX],
        ASIN: ['asin', GeneratorOrder.Arduino.UNARY_POSTFIX],
        ACOS: ['acos', GeneratorOrder.Arduino.UNARY_POSTFIX],
        ATAN: ['atan', GeneratorOrder.Arduino.UNARY_POSTFIX]
    };
    const argument = generator.valueToCode(block, 'NUM', GeneratorOrder.Arduino.NONE);
    const operator = block.getFieldValue('OP');
    const [funcName, order] = OPERATORS[operator];
    const code = `${funcName}(${argument})`;
    if (operator in ['ASIN', 'ACOS', 'ATAN']) {
        generator._includes['math.h'] = '#include <math.h>';
    }
    return [code, order];
};

const mathConstant = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const CONSTANTS: { [key: string]: string } = {
        PI: 'PI',
        E: 'EULER',
        GOLDEN_RATIO: '1,61803398874989484820',
        SQRT2: 'M_SQRT2',
        SQRT1_2: 'M_SQRT1_2',
        INFINITY: 'INFINITY'
    };
    const constant = block.getFieldValue('CONSTANT');
    if (!constant || !(constant in CONSTANTS)) {
        throw new Error(`Unknown math constant: ${constant}`);
    }
    const code = CONSTANTS[constant];
    if (['PI','E'].includes(constant)) {
        generator._includes['math.h'] = '#include <math.h>';
    }
    return [code, GeneratorOrder.Arduino.ATOMIC];
};

const mathNumberProperty = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const PROPERTY: { [key: string]: [string | null, GeneratorOrder<'Arduino'>, GeneratorOrder<'Arduino'>] } = {
        EVEN: [' & 1 ? false : true', GeneratorOrder.Arduino.BITWISE_AND, GeneratorOrder.Arduino.CONDITIONAL],
        ODD: [' & 1 ? true : false', GeneratorOrder.Arduino.BITWISE_AND, GeneratorOrder.Arduino.CONDITIONAL],
        PRIME: [null, GeneratorOrder.Arduino.NONE, GeneratorOrder.Arduino.UNARY_POSTFIX],
        WHOLE: [' % 1 == 0', GeneratorOrder.Arduino.MULTIPLICATIVE, GeneratorOrder.Arduino.EQUALITY],
        POSITIVE: [' > 0', GeneratorOrder.Arduino.RELATIONAL, GeneratorOrder.Arduino.RELATIONAL],
        NEGATIVE: [' < 0', GeneratorOrder.Arduino.RELATIONAL, GeneratorOrder.Arduino.RELATIONAL],
        DIVISIBLE_BY: [' % $1 == 0', GeneratorOrder.Arduino.MULTIPLICATIVE, GeneratorOrder.Arduino.EQUALITY]
    };
    const property = block.getFieldValue('PROPERTY');
    const [suffix, inputOrder, outputOrder] = PROPERTY[property];
    const numberToCheck = generator.valueToCode(block, 'NUMBER_TO_CHECK', GeneratorOrder.Arduino.NONE);
    let code;
    if (property === 'PRIME') {
        const functionName = generator.provideFunction_(
            'mathIsPrime',
            `
            bool ${generator.FUNCTION_NAME_PLACEHOLDER_}(int n) {
                if (n <= 1) return false;
                if (n <= 3) return true;
                if (n & 1 == 0 || n % 3 == 0) return false;
                for (int i = 5; i * i <= n; i += 6) {
                    if (n % (i -1) == 0 || n % (i + 1) == 0) return false;
                }
                return true;
            }
            `
        );
        code = `${functionName}(${numberToCheck})`;
    } else if (property === 'DIVISIBLE_BY' && suffix) {
        const divisor = generator.valueToCode(block, 'DIVISOR', inputOrder);
        code = numberToCheck + suffix.replace('$1', divisor);
    } else {
        code = numberToCheck + suffix;
    }
    return [code, outputOrder];
};

const mathChange = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const argument = generator.valueToCode(block, 'DELTA', GeneratorOrder.Arduino.NONE);
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    return `${varName} += ${argument};\n`;
};

const mathRound = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const OPERATORS: { [key: string]: string } = {
        ROUND: 'round($0)',
        ROUNDUP: 'int($0 + 0.5)',
        ROUNDDOWN: 'int($0)'
    };
    const argument = generator.valueToCode(block, 'NUM', GeneratorOrder.Arduino.NONE);
    const operator = block.getFieldValue('OP');
    const template = OPERATORS[operator];
    const code = template.replace('$0', argument);
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const mathOnList = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const func = block.getFieldValue('OP');
    const list = generator.valueToCode(block, 'LIST', GeneratorOrder.Arduino.NONE);
    generator._includes['simpleList'] = '#include <SimpleList.h>'; // FIXME: this should be including the right header when we have a list library!
    let code = '';
    switch (func) {
        case 'SUM': {
            const functionName = generator.provideFunction_(
                'mathSumList',
                `
                int ${generator.FUNCTION_NAME_PLACEHOLDER_}(SimpleList list) {
                    int sum = 0;
                    for (int i = 0; i < list.size(); i++) {
                        sum += list.get(i);
                    }
                    return sum;
                }
                `
            );
            code = `${functionName}(${list})`;
            break;
        }
        // Additional list operations can be implemented here.
        // TODO: MIN, MAX, AVERAGE, MEDIAN, MODE, STD_DEV, RANDOM
        default:
            code = '0';
    }
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const mathModulo = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const argument0 = generator.valueToCode(block, 'DIVIDEND', GeneratorOrder.Arduino.NONE);
    const argument1 = generator.valueToCode(block, 'DIVISOR', GeneratorOrder.Arduino.NONE);
    const code = `${argument0} % ${argument1}`;
    return [code, GeneratorOrder.Arduino.MULTIPLICATIVE];
};

const mathConstrain = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const argument = generator.valueToCode(block, 'VALUE', GeneratorOrder.Arduino.NONE);
    const low = generator.valueToCode(block, 'LOW', GeneratorOrder.Arduino.NONE);
    const high = generator.valueToCode(block, 'HIGH', GeneratorOrder.Arduino.NONE);
    const code = `constrain(${argument}, ${low}, ${high})`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const mathRandomInt = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const from = generator.valueToCode(block, 'FROM', GeneratorOrder.Arduino.NONE);
    const to = generator.valueToCode(block, 'TO', GeneratorOrder.Arduino.NONE);
    const code = `random(${from}, ${to} + 1)`;
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

const mathRandomFloat = function (_block: Blockly.Block, _generator: typeof Generators.Arduino) {
    const code = 'random(2^32 - 1) / float(2^32 - 1)';
    return [code, GeneratorOrder.Arduino.MULTIPLICATIVE];
};

const mathAtan2 = function (block: Blockly.Block, generator: typeof Generators.Arduino) {
    const argument0 = generator.valueToCode(block, 'Y', GeneratorOrder.Arduino.NONE);
    const argument1 = generator.valueToCode(block, 'X', GeneratorOrder.Arduino.NONE);
    const code = `atan2(${argument0}, ${argument1})`;
    generator._includes['math.h'] = '#include <math.h>';
    return [code, GeneratorOrder.Arduino.UNARY_POSTFIX];
};

export const math = {
    [Names.Common.Math.NUMBER]: mathNumber,
    [Names.Common.Math.ARITHMETIC]: mathArithmetic,
    [Names.Common.Math.SINGLE]: mathSingle,
    [Names.Common.Math.TRIG]: mathTrig,
    [Names.Common.Math.CONSTANT]: mathConstant,
    [Names.Common.Math.NUMBER_PROPERTY]: mathNumberProperty,
    [Names.Common.Math.CHANGE]: mathChange,
    [Names.Common.Math.ROUND]: mathRound,
    [Names.Common.Math.ON_LIST]: mathOnList,
    [Names.Common.Math.MODULO]: mathModulo,
    [Names.Common.Math.CONSTRAIN]: mathConstrain,
    [Names.Common.Math.RANDOM_INT]: mathRandomInt,
    [Names.Common.Math.RANDOM_FLOAT]: mathRandomFloat,
    [Names.Common.Math.ATAN2]: mathAtan2
};
