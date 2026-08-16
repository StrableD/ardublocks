import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { MathNames } from './names';
import { BlockWithReturn, ForBlock } from '@/features';
import type { Block } from 'blockly';

const mathNumber = function (block: Block, _generator: ArduinoGenerator): BlockWithReturn {
    const code = Number(block.getFieldValue('NUM')).toString();
    return [code, Order.ATOMIC];
};

const mathArithmetic = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: [string, Order] } = {
        ADD: [' + ', Order.ADDITIVE],
        MINUS: [' - ', Order.ADDITIVE],
        MULTIPLY: [' * ', Order.MULTIPLICATIVE],
        DIVIDE: [' / ', Order.MULTIPLICATIVE]
    };
    const argument0 = generator.valueToCode(block, 'A', Order.NONE);
    const argument1 = generator.valueToCode(block, 'B', Order.NONE);
    const operator = block.getFieldValue('OP');
    if (operator == 'POWER') {
        const code = `pow(${argument0}, ${argument1})`;
        return [code, Order.UNARY_POSTFIX];
    }
    const [operatorSymbol, order] = OPERATORS[operator];
    const code = `${argument0}${operatorSymbol}${argument1}`;
    return [code, order];
};

const mathSingle = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: [string, Order] } = {
        ROOT: ['sqrt($0)', Order.UNARY_POSTFIX],
        ABS: ['abs($0)', Order.UNARY_POSTFIX],
        NEG: ['-$0', Order.UNARY_PREFIX],
        LN: ['log($0)', Order.UNARY_POSTFIX],
        LOG10: ['log10($0)', Order.UNARY_POSTFIX],
        EXP: ['exp($0)', Order.UNARY_POSTFIX],
        POW10: ['pow(10, $0)', Order.UNARY_POSTFIX]
    };
    const argument = generator.valueToCode(block, 'NUM', Order.NONE);
    const operator = block.getFieldValue('OP');
    const [template, order] = OPERATORS[operator];
    const code = template.replace('$0', argument);
    return [code, order];
};

const mathTrig = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: [string, Order] } = {
        SIN: ['sin', Order.UNARY_POSTFIX],
        COS: ['cos', Order.UNARY_POSTFIX],
        TAN: ['tan', Order.UNARY_POSTFIX],
        ASIN: ['asin', Order.UNARY_POSTFIX],
        ACOS: ['acos', Order.UNARY_POSTFIX],
        ATAN: ['atan', Order.UNARY_POSTFIX]
    };
    const argument = generator.valueToCode(block, 'NUM', Order.NONE);
    const operator = block.getFieldValue('OP');
    const [funcName, order] = OPERATORS[operator];
    const code = `${funcName}(${argument})`;
    return [code, order];
};

const mathConstant = function (block: Block, _generator: ArduinoGenerator): BlockWithReturn {
    const CONSTANTS: { [key: string]: string } = {
        PI: 'M_PI',
        E: 'M_E',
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
    return [code, Order.ATOMIC];
};

const mathNumberProperty = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const PROPERTY: { [key: string]: [string | null, Order, Order] } = {
        EVEN: [' & 1 ? false : true', Order.BITWISE_AND, Order.CONDITIONAL],
        ODD: [' & 1 ? true : false', Order.BITWISE_AND, Order.CONDITIONAL],
        PRIME: [null, Order.NONE, Order.UNARY_POSTFIX],
        WHOLE: [' % 1 == 0', Order.MULTIPLICATIVE, Order.EQUALITY],
        POSITIVE: [' > 0', Order.RELATIONAL, Order.RELATIONAL],
        NEGATIVE: [' < 0', Order.RELATIONAL, Order.RELATIONAL],
        DIVISIBLE_BY: [' % $1 == 0', Order.MULTIPLICATIVE, Order.EQUALITY]
    };
    const property = block.getFieldValue('PROPERTY');
    const [suffix, inputOrder, outputOrder] = PROPERTY[property];
    const numberToCheck = generator.valueToCode(block, 'NUMBER_TO_CHECK', Order.NONE);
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

const mathChange = function (block: Block, generator: ArduinoGenerator) {
    const argument = generator.valueToCode(block, 'DELTA', Order.NONE);
    const varName = generator.getVariableName(block.getFieldValue('VAR'));
    return `${varName} += ${argument};\n`;
};

const mathRound = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const OPERATORS: { [key: string]: string } = {
        ROUND: 'round($0)',
        ROUNDUP: 'int($0 + 0.5)',
        ROUNDDOWN: 'int($0)'
    };
    const argument = generator.valueToCode(block, 'NUM', Order.NONE);
    const operator = block.getFieldValue('OP');
    const template = OPERATORS[operator];
    const code = template.replace('$0', argument);
    return [code, Order.UNARY_POSTFIX];
};

/**
 * Configuration descriptor for a math-on-list C++ helper function.
 */
interface MathListOperation {
    /** The base function name registered with the generator. */
    readonly functionName: string;
    /**
     * Generates the C++ template function definition.
     *
     * @param functionPlaceholder - The unique function name placeholder to replace.
     * @returns The C++ function template definition string.
     */
    readonly template: (functionPlaceholder: string) => string;
}

/**
 * Mapping of list math operation keys to their corresponding C++ function definitions.
 */
const MATH_ON_LIST_OPERATIONS: Record<string, MathListOperation> = {
    SUM: {
        functionName: 'mathSumList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
T ${functionPlaceholder}(const T (&arr)[N]) {
    T sum = 0;
    for (size_t i = 0; i < N; ++i) {
        sum += arr[i];
    }
    return sum;
}
`
    },
    MIN: {
        functionName: 'mathMinList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
T ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0;
    T minVal = arr[0];
    for (size_t i = 1; i < N; ++i) {
        if (arr[i] < minVal) {
            minVal = arr[i];
        }
    }
    return minVal;
}
`
    },
    MAX: {
        functionName: 'mathMaxList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
T ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0;
    T maxVal = arr[0];
    for (size_t i = 1; i < N; ++i) {
        if (arr[i] > maxVal) {
            maxVal = arr[i];
        }
    }
    return maxVal;
}
`
    },
    AVERAGE: {
        functionName: 'mathAverageList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
double ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0.0;
    double sum = 0.0;
    for (size_t i = 0; i < N; ++i) {
        sum += arr[i];
    }
    return sum / N;
}
`
    },
    MEDIAN: {
        functionName: 'mathMedianList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
double ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0.0;
    T sorted[N];
    for (size_t i = 0; i < N; ++i) {
        sorted[i] = arr[i];
    }
    for (size_t i = 0; i < N - 1; ++i) {
        for (size_t j = 0; j < N - i - 1; ++j) {
            if (sorted[j] > sorted[j + 1]) {
                T temp = sorted[j];
                sorted[j] = sorted[j + 1];
                sorted[j + 1] = temp;
            }
        }
    }
    if (N % 2 == 1) {
        return sorted[N / 2];
    } else {
        return (sorted[N / 2 - 1] + sorted[N / 2]) / 2.0;
    }
}
`
    },
    MODE: {
        functionName: 'mathModeList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
T ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0;
    T modeVal = arr[0];
    size_t maxCount = 0;
    for (size_t i = 0; i < N; ++i) {
        size_t count = 0;
        for (size_t j = 0; j < N; ++j) {
            if (arr[j] == arr[i]) {
                ++count;
            }
        }
        if (count > maxCount) {
            maxCount = count;
            modeVal = arr[i];
        }
    }
    return modeVal;
}
`
    },
    STD_DEV: {
        functionName: 'mathStdDevList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
double ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0.0;
    double sum = 0.0;
    for (size_t i = 0; i < N; ++i) {
        sum += arr[i];
    }
    double mean = sum / N;
    double sumSqDiff = 0.0;
    for (size_t i = 0; i < N; ++i) {
        double diff = arr[i] - mean;
        sumSqDiff += diff * diff;
    }
    return sqrt(sumSqDiff / N);
}
`
    },
    RANDOM: {
        functionName: 'mathRandomList',
        template: (functionPlaceholder: string) => `
template <typename T, size_t N>
T ${functionPlaceholder}(const T (&arr)[N]) {
    if (N == 0) return 0;
    return arr[random(0, N)];
}
`
    }
};

/**
 * Generates Arduino C++ code for performing mathematical/statistical operations on an array (list).
 *
 * Supported operations:
 * - `SUM`: Calculates the sum of all elements in the array.
 * - `MIN`: Finds the minimum value in the array.
 * - `MAX`: Finds the maximum value in the array.
 * - `AVERAGE`: Computes the arithmetic mean of all elements.
 * - `MEDIAN`: Computes the median value of the array.
 * - `MODE`: Finds the most frequently occurring value in the array.
 * - `STD_DEV`: Calculates the population standard deviation of the array elements.
 * - `RANDOM`: Picks a pseudo-random element from the array.
 *
 * @param block - The Blockly block instance containing the operation type and list input.
 * @param generator - The Arduino code generator instance.
 * @returns A tuple with the generated function call expression and the operator precedence.
 */
const mathOnList = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const operator = block.getFieldValue('OP');
    const list = generator.valueToCode(block, 'LIST', Order.NONE);
    const operation = MATH_ON_LIST_OPERATIONS[operator];

    if (!operation) {
        return ['0', Order.UNARY_POSTFIX];
    }

    const functionName = generator.provideFunction_(
        operation.functionName,
        operation.template(generator.FUNCTION_NAME_PLACEHOLDER_)
    );
    const code = `${functionName}(${list})`;
    return [code, Order.UNARY_POSTFIX];
};

const mathModulo = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const argument0 = generator.valueToCode(block, 'DIVIDEND', Order.NONE);
    const argument1 = generator.valueToCode(block, 'DIVISOR', Order.NONE);
    const code = `${argument0} % ${argument1}`;
    return [code, Order.MULTIPLICATIVE];
};

const mathConstrain = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const argument = generator.valueToCode(block, 'VALUE', Order.NONE);
    const low = generator.valueToCode(block, 'LOW', Order.NONE);
    const high = generator.valueToCode(block, 'HIGH', Order.NONE);
    const code = `constrain(${argument}, ${low}, ${high})`;
    return [code, Order.UNARY_POSTFIX];
};

const mathRandomInt = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const from = generator.valueToCode(block, 'FROM', Order.NONE);
    const to = generator.valueToCode(block, 'TO', Order.NONE);
    const code = `random(${from}, ${to} + 1)`;
    return [code, Order.UNARY_POSTFIX];
};

const mathRandomFloat = function (_block: Block, _generator: ArduinoGenerator): BlockWithReturn {
    const code = 'random(2^32 - 1) / float(2^32 - 1)';
    return [code, Order.MULTIPLICATIVE];
};

const mathAtan2 = function (block: Block, generator: ArduinoGenerator): BlockWithReturn {
    const argument0 = generator.valueToCode(block, 'Y', Order.NONE);
    const argument1 = generator.valueToCode(block, 'X', Order.NONE);
    const code = `atan2(${argument0}, ${argument1})`;
    return [code, Order.UNARY_POSTFIX];
};

export const math = {
    [MathNames.NUMBER]: mathNumber,
    [MathNames.ARITHMETIC]: mathArithmetic,
    [MathNames.SINGLE]: mathSingle,
    [MathNames.TRIG]: mathTrig,
    [MathNames.CONSTANT]: mathConstant,
    [MathNames.NUMBER_PROPERTY]: mathNumberProperty,
    [MathNames.CHANGE]: mathChange,
    [MathNames.ROUND]: mathRound,
    [MathNames.ON_LIST]: mathOnList,
    [MathNames.MODULO]: mathModulo,
    [MathNames.CONSTRAIN]: mathConstrain,
    [MathNames.RANDOM_INT]: mathRandomInt,
    [MathNames.RANDOM_FLOAT]: mathRandomFloat,
    [MathNames.ATAN2]: mathAtan2
} satisfies ForBlock;
