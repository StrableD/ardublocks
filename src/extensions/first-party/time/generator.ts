import type { Block } from 'blockly';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { TimeNames } from './names';
import { BlockWithReturn, CodeGenerator } from '@/features';

const delay = function (block: Block, generator: CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', Order.UNARY_POSTFIX) || '0';
    const code = `delay(${duration});\n`;
    return code;
};

const delayMicroseconds = function (block: Block, generator: CodeGenerator) {
    const duration = generator.valueToCode(block, 'DURATION', Order.UNARY_POSTFIX) || '0';
    const code = `delayMicroseconds(${duration});\n`;
    return code;
};

const millis = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    const code = `millis()`;
    return [code, Order.UNARY_POSTFIX];
};

const micros = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    const code = `micros()`;
    return [code, Order.UNARY_POSTFIX];
};

export const time = {
    [TimeNames.DELAY]: delay,
    [TimeNames.DELAY_MICROSECONDS]: delayMicroseconds,
    [TimeNames.MILLIS]: millis,
    [TimeNames.MICROS]: micros
};
