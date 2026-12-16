import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import type * as Blockly from 'blockly';
import { SerialNames } from './names';

const begin = {
    type: SerialNames.BEGIN,
    message0: 'Start serial with rate %1',
    args0: [
        {
            type: 'input_value',
            name: 'BAUD_RATE',
            check: 'Number',
            precision: 1,
            minValue: 0
        }
    ],
    style: 'arduino_block',
    tooltip: 'Initializes and starts serial port for the given baud rate. After this serial communication can occur',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const end = {
    type: SerialNames.END,
    message0: 'Disable serial communication',
    style: 'arduino_block',
    tooltip: 'Disables serial communication resulting in freeing the RX and TX pin for something else',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const peek = {
    type: SerialNames.PEEK,
    message0: 'Peek at the next character',
    style: 'arduino_block',
    tooltip: 'Returns the next byte (character) without removing it from the serial buffer',
    helpUrl: '',
    output: 'Number'
};

const flush = {
    type: SerialNames.FLUSH,
    message0: 'Wait until outgoing messages are sent',
    style: 'arduino_block',
    tooltip: 'Waits for the transmission of outgoing serial data to complete',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const write = {
    type: SerialNames.WRITE,
    message0: 'Send %1 as binary data',
    args0: [{ type: 'input_value', name: 'VALUE' }],
    style: 'arduino_block',
    tooltip: 'Sends data as bytes. Check if sending is possible without blocking with the "available for writing" block',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

type CommonSerialBlock = Blockly.Block;

interface AvailableBlock extends CommonSerialBlock {
    _options: [string, string][];
    validate: (newValue: string) => string;
}

function defineAvailableBlock(ctx: ExtensionContext) {
    const available = {
        _options: [
            ['used', 'PORT'],
            ['read from', 'READ'],
            ['written to', 'WRITE']
        ],

        init: function (this: AvailableBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Checks for availability of the Serial connection to use it, read from it or write to it');

            const dropdown = new ctx.Blockly.FieldDropdown(this._options, this.validate.bind(this));
            this.appendDummyInput().appendField('Serial port can be').appendField(dropdown, 'TYPE');
            this.setOutput(true);
        },
        validate: function (this: AvailableBlock, newValue: string) {
            if (newValue === 'PORT') {
                this.setOutput(true, 'Boolean');
            } else {
                this.setOutput(true, 'Number');
            }
            return newValue;
        }
    };
    return available;
}

type PrintSerialBlock = CommonSerialBlock;

function definePrintBlock(ctx: ExtensionContext) {
    const print = {
        init: function (this: PrintSerialBlock) {
            this.setTooltip('Prints and sends the given text to the Serial connection');
            this.setHelpUrl('');
            this.setStyle('arduino_block');

            const check = new ctx.Blockly.FieldCheckbox();
            const input = new ctx.Blockly.FieldTextInput('Hello world!');

            this.appendDummyInput().appendField('Print').appendField(input, 'VALUE').appendField('with a new line').appendField(check, 'NEWLINE');
            this.setNextStatement(true);
            this.setPreviousStatement(true);
        }
    };
    return print;
}

interface ReadSerialBlock extends CommonSerialBlock {
    _options: [string, string][];
    validate: (newValue: string) => string;
    updateCheck: (newValue: string) => void;
}

function defineReadBlock(ctx: ExtensionContext) {
    const read = {
        _options: [
            ['', 'INT'],
            ['bytes', 'BYTES'],
            ['string', 'STRING']
        ],
        init: function (this: ReadSerialBlock) {
            this.setTooltip('Reads incoming serial data and consumes it from the serial buffer');
            this.setHelpUrl('');
            this.setStyle('arduino_block');

            const dropdown = new ctx.Blockly.FieldDropdown(this._options, this.validate.bind(this));

            this.appendDummyInput('DUMMY').appendField('Read').appendField(dropdown, 'TYPE').appendField('from Serial');
            this.setOutput(true);
        },
        validate: function (this: ReadSerialBlock, newValue: string) {
            this.updateCheck(newValue);
            return newValue;
        },
        updateCheck(this: ReadSerialBlock, newValue: string) {
            const input = this.getInput('DUMMY');
            if (input === null) {
                return;
            }
            input.removeField('UNTIL', true);
            input.removeField('TERMINATOR', true);
            input.removeField('BUFFER', true);
            input.removeField('LENGTH', true);
            if (newValue === 'BYTES' || newValue === 'BYTE') {
                const buffer = new ctx.Blockly.FieldVariable('buffer', undefined, ['Array'], 'Array');
                const length = new ctx.Blockly.FieldNumber(undefined, 0, undefined, 1);
                input.appendField(buffer, 'BUFFER').appendField(length, 'LENGTH');
            }
            if (newValue !== 'INT') {
                const terminator = new ctx.Blockly.FieldTextInput('');
                const validate: Blockly.FieldCheckboxValidator = newValue => {
                    if (newValue === 'TRUE') {
                        input.appendField(terminator, 'TERMINATOR');
                    } else {
                        input.removeField('TERMINATOR', true);
                    }
                    return newValue;
                };
                const until = new ctx.Blockly.FieldCheckbox(undefined, validate);
                input.appendField('until').appendField(until, 'UNTIL');
            }
            if (newValue === 'INT') {
                this.setOutput(true, 'Number');
                this.setPreviousStatement(false);
                this.setNextStatement(false);
            } else if (newValue === 'STRING') {
                this.setOutput(true, 'Text');
                this.setPreviousStatement(false);
                this.setNextStatement(false);
            } else {
                this.setOutput(false);
                this.setPreviousStatement(true);
                this.setNextStatement(true);
            }
        }
    };
    return read;
}

interface ParseSerialBlock extends CommonSerialBlock {
    _options: [string, string][];
}

function defineParseBlock(ctx: ExtensionContext) {
    const parse = {
        _options: [
            ['int', 'INT'],
            ['float', 'FLOAT']
        ],
        init: function (this: ParseSerialBlock) {
            this.setTooltip('Parses incoming data to a number');
            this.setHelpUrl('');
            this.setStyle('arduino_block');

            const dropdown = new ctx.Blockly.FieldDropdown(this._options);
            this.appendDummyInput().appendField('Parse serial data to').appendField(dropdown, 'TYPE');
            this.setOutput(true, 'Number');
        }
    };
    return parse;
}

interface FindSerialBlock extends CommonSerialBlock {
    validate: Blockly.FieldCheckboxValidator;
}

function defineFindBlock(ctx: ExtensionContext) {
    const find = {
        init: function (this: FindSerialBlock) {
            this.setTooltip('Reads incoming serial data and consumes it from the serial buffer');
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setOutput(true, 'Boolean');
            const until = new ctx.Blockly.FieldCheckbox(undefined, this.validate.bind(this));
            const target = new ctx.Blockly.FieldTextInput();
            this.appendDummyInput('DUMMY').appendField('Find').appendField(target, 'TARGET').appendField('in serial data').appendField(until, 'UNTIL');
        },

        validate: function (this: FindSerialBlock, newValue: string) {
            const input = this.getInput('DUMMY');
            if (input === null) {
                return;
            }
            input.removeField('UNTIL_TEXT', true);
            input.removeField('TERMINATOR', true);
            if (newValue === 'TRUE') {
                input.appendField('until', 'UNTIL_TEXT');
                const terminator = new ctx.Blockly.FieldTextInput();
                input.appendField(terminator, 'TERMINATOR');
            }
            return newValue;
        }
    };
    return find;
}

export const serial = defineBlocks([begin, end, peek, flush, write]);
export const activate = (ctx: ExtensionContext) => {
    const blocks: {
        [key: string]: unknown;
    } = {};

    blocks[SerialNames.AVAILABLE] = defineAvailableBlock(ctx);
    blocks[SerialNames.PRINT] = definePrintBlock(ctx);
    blocks[SerialNames.READ] = defineReadBlock(ctx);
    blocks[SerialNames.PARSE] = defineParseBlock(ctx);
    blocks[SerialNames.FIND] = defineFindBlock(ctx);

    ctx.Blockly.common.defineBlocks(blocks);
};
