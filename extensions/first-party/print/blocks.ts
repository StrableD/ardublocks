import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { PrintNames } from './names';

const formatOptions: [string, string][] = [
    ['None', 'NONE'],
    ['Decimal', 'DEC'],
    ['Hexadecimal', 'HEX'],
    ['Octal', 'OCT'],
    ['Binary', 'BIN']
];

const printBlock = {
    type: PrintNames.PRINT,
    message0: 'Print %1 to %2 format %3',
    args0: [
        {
            type: 'input_value',
            name: 'VALUE'
        },
        {
            type: 'field_input',
            name: 'TARGET',
            text: 'Serial'
        },
        {
            type: 'field_dropdown',
            name: 'FORMAT',
            options: formatOptions
        }
    ],
    style: 'arduino_block',
    tooltip: 'Prints data to the target stream or print object.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const printlnBlock = {
    type: PrintNames.PRINTLN,
    message0: 'Print line %1 to %2 format %3',
    args0: [
        {
            type: 'input_value',
            name: 'VALUE'
        },
        {
            type: 'field_input',
            name: 'TARGET',
            text: 'Serial'
        },
        {
            type: 'field_dropdown',
            name: 'FORMAT',
            options: formatOptions
        }
    ],
    style: 'arduino_block',
    tooltip: 'Prints data followed by a newline to the target stream or print object.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const writeBlock = {
    type: PrintNames.WRITE,
    message0: 'Write %1 byte to %2',
    args0: [
        {
            type: 'input_value',
            name: 'VALUE'
        },
        {
            type: 'field_input',
            name: 'TARGET',
            text: 'Serial'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Writes binary data to the target stream or print object.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

export const print = defineBlocks([printBlock, printlnBlock, writeBlock]);

/**
 * Activates dynamic block definitions for Print if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
