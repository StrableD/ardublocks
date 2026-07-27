import type { CodeGenerator, BlockWithReturn } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import type { Block } from 'blockly';
import { TimeNames } from './names';

const delay = (block: Block, generator: CodeGenerator) => {
    const duration = generator.valueToCode(block, 'DURATION', Order.ATOMIC) || '0';
    const code = `delay(${duration});\n`;
    return code;
};

const delayMicroseconds = (block: Block, generator: CodeGenerator) => {
    const duration = generator.valueToCode(block, 'DURATION', Order.ATOMIC) || '0';
    const code = `delayMicroseconds(${duration});\n`;
    return code;
};

const millis = (_block: Block, _generator: CodeGenerator): BlockWithReturn => {
    const code = `millis()`;
    return [code, Order.UNARY_POSTFIX];
};

const micros = (_block: Block, _generator: CodeGenerator): BlockWithReturn => {
    const code = `micros()`;
    return [code, Order.UNARY_POSTFIX];
};

export const time = {
    [TimeNames.DELAY]: delay,
    [TimeNames.DELAY_MICROSECONDS]: delayMicroseconds,
    [TimeNames.MILLIS]: millis,
    [TimeNames.MICROS]: micros
};
