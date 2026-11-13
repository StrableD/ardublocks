import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { WireNames } from './names';

const beginBlock = {
    type: WireNames.BEGIN,
    message0: 'Wire Begin %1',
    args0: [
        {
            type: 'field_input',
            name: 'ADDRESS',
            text: ''
        }
    ],
    style: 'arduino_block',
    tooltip: 'Initializes the Wire library and joins the I2C bus as master or slave.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const requestFromBlock = {
    type: WireNames.REQUEST_FROM,
    message0: 'Wire request %2 bytes from address %1',
    args0: [
        {
            type: 'field_input',
            name: 'ADDRESS',
            text: '0x00'
        },
        {
            type: 'field_input',
            name: 'QUANTITY',
            text: '1'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Used by master to request bytes from a slave device.',
    helpUrl: ''
};

const beginTransmissionBlock = {
    type: WireNames.BEGIN_TRANSMISSION,
    message0: 'Wire begin transmission to %1',
    args0: [
        {
            type: 'field_input',
            name: 'ADDRESS',
            text: '0x00'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Begins a transmission to the I2C slave device with given address.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const endTransmissionBlock = {
    type: WireNames.END_TRANSMISSION,
    message0: 'Wire end transmission with stop %1',
    args0: [
        {
            type: 'field_dropdown',
            name: 'STOP',
            options: [
                ['true', 'TRUE'],
                ['false', 'FALSE']
            ]
        }
    ],
    style: 'arduino_block',
    tooltip: 'Ends transmission to slave device and transmits bytes queued by write().',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const writeBlock = {
    type: WireNames.WRITE,
    message0: 'Wire write %1',
    args0: [
        {
            type: 'field_input',
            name: 'VALUE',
            text: '0'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Writes data to slave in response to request or queues bytes for transmission.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const availableBlock = {
    type: WireNames.AVAILABLE,
    message0: 'Wire bytes available',
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Returns the number of bytes available for retrieval with read().',
    helpUrl: ''
};

const readBlock = {
    type: WireNames.READ,
    message0: 'Wire read byte',
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Reads a byte transmitted from slave to master or vice-versa.',
    helpUrl: ''
};

export const wire = defineBlocks([
    beginBlock,
    requestFromBlock,
    beginTransmissionBlock,
    endTransmissionBlock,
    writeBlock,
    availableBlock,
    readBlock
]);

/**
 * Activates dynamic block definitions for Wire if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
