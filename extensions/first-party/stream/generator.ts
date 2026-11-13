import type { Block } from 'blockly';
import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { StreamNames } from './names';

const streamSetTimeout = function (block: Block, generator: CodeGenerator): string {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    const timeout = generator.valueToCode(block, 'TIMEOUT', Order.UNARY_POSTFIX) || '1000';
    return `${stream}.setTimeout(${timeout});\n`;
};

const streamAvailable = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.available()`, Order.UNARY_POSTFIX];
};

const streamRead = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.read()`, Order.UNARY_POSTFIX];
};

const streamPeek = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.peek()`, Order.UNARY_POSTFIX];
};

const streamFlush = function (block: Block, _generator: CodeGenerator): string {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return `${stream}.flush();\n`;
};

const streamParseInt = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.parseInt()`, Order.UNARY_POSTFIX];
};

const streamParseFloat = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.parseFloat()`, Order.UNARY_POSTFIX];
};

const streamFind = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    let target = '';
    if (block.getInput('TARGET')) {
        target = generator.valueToCode(block, 'TARGET', Order.UNARY_POSTFIX) || '';
    } else if (block.getField('TARGET')) {
        target = generator.quote(block.getFieldValue('TARGET'));
    }
    return [`${stream}.find(${target})`, Order.UNARY_POSTFIX];
};

const streamReadString = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const stream = block.getFieldValue('STREAM') || 'Serial';
    return [`${stream}.readString()`, Order.UNARY_POSTFIX];
};

export const stream = {
    [StreamNames.SET_TIMEOUT]: streamSetTimeout,
    [StreamNames.AVAILABLE]: streamAvailable,
    [StreamNames.READ]: streamRead,
    [StreamNames.PEEK]: streamPeek,
    [StreamNames.FLUSH]: streamFlush,
    [StreamNames.PARSE_INT]: streamParseInt,
    [StreamNames.PARSE_FLOAT]: streamParseFloat,
    [StreamNames.FIND]: streamFind,
    [StreamNames.READ_STRING]: streamReadString
};
