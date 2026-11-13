import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { StreamNames } from './names';

const setTimeoutBlock = {
    type: StreamNames.SET_TIMEOUT,
    message0: 'Set timeout for %1 to %2 ms',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        },
        {
            type: 'input_value',
            name: 'TIMEOUT',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Sets maximum milliseconds to wait for stream data.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const availableBlock = {
    type: StreamNames.AVAILABLE,
    message0: 'Bytes available on stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Returns the number of bytes available for reading from the stream.',
    helpUrl: ''
};

const readBlock = {
    type: StreamNames.READ,
    message0: 'Read byte from stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Reads next available byte from stream.',
    helpUrl: ''
};

const peekBlock = {
    type: StreamNames.PEEK,
    message0: 'Peek byte from stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Returns next byte from stream buffer without removing it.',
    helpUrl: ''
};

const flushBlock = {
    type: StreamNames.FLUSH,
    message0: 'Flush stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Waits for outgoing stream data transmission to complete.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const parseIntBlock = {
    type: StreamNames.PARSE_INT,
    message0: 'Parse int from stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Looks for the next valid integer value in the stream.',
    helpUrl: ''
};

const parseFloatBlock = {
    type: StreamNames.PARSE_FLOAT,
    message0: 'Parse float from stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Looks for the next valid float value in the stream.',
    helpUrl: ''
};

const findBlock = {
    type: StreamNames.FIND,
    message0: 'Stream %1 find %2',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        },
        {
            type: 'field_input',
            name: 'TARGET',
            text: ''
        }
    ],
    output: 'Boolean',
    style: 'arduino_block',
    tooltip: 'Reads data from the stream until target string is found.',
    helpUrl: ''
};

const readStringBlock = {
    type: StreamNames.READ_STRING,
    message0: 'Read string from stream %1',
    args0: [
        {
            type: 'field_input',
            name: 'STREAM',
            text: 'Serial'
        }
    ],
    output: 'String',
    style: 'arduino_block',
    tooltip: 'Reads characters from stream into a String.',
    helpUrl: ''
};

export const stream = defineBlocks([
    setTimeoutBlock,
    availableBlock,
    readBlock,
    peekBlock,
    flushBlock,
    parseIntBlock,
    parseFloatBlock,
    findBlock,
    readStringBlock
]);

/**
 * Activates dynamic block definitions for Stream if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
