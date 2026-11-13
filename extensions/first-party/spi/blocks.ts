import { defineBlocks, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { SPINames } from './names';

const beginBlock = {
    type: SPINames.BEGIN,
    message0: 'SPI Begin',
    style: 'arduino_block',
    tooltip: 'Initializes the SPI bus by setting SCK, MOSI, and SS to outputs, pulling SCK and MOSI low, and SS high.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const endBlock = {
    type: SPINames.END,
    message0: 'SPI End',
    style: 'arduino_block',
    tooltip: 'Disables the SPI bus (leaving pin modes unchanged).',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const transferBlock = {
    type: SPINames.TRANSFER,
    message0: 'SPI Transfer %1',
    args0: [
        {
            type: 'input_value',
            name: 'VALUE',
            check: 'Number'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Transfers a byte over the SPI bus, returning the received byte.',
    helpUrl: ''
};

const setBitOrderBlock = {
    type: SPINames.SET_BIT_ORDER,
    message0: 'SPI Set bit order %1',
    args0: [
        {
            type: 'field_dropdown',
            name: 'ORDER',
            options: [
                ['MSBFIRST', 'MSBFIRST'],
                ['LSBFIRST', 'LSBFIRST']
            ]
        }
    ],
    style: 'arduino_block',
    tooltip: 'Sets the order of bits shifted out and in.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const setClockDividerBlock = {
    type: SPINames.SET_CLOCK_DIVIDER,
    message0: 'SPI Set clock divider %1',
    args0: [
        {
            type: 'field_dropdown',
            name: 'DIVIDER',
            options: [
                ['SPI_CLOCK_DIV2', 'SPI_CLOCK_DIV2'],
                ['SPI_CLOCK_DIV4', 'SPI_CLOCK_DIV4'],
                ['SPI_CLOCK_DIV8', 'SPI_CLOCK_DIV8'],
                ['SPI_CLOCK_DIV16', 'SPI_CLOCK_DIV16'],
                ['SPI_CLOCK_DIV32', 'SPI_CLOCK_DIV32'],
                ['SPI_CLOCK_DIV64', 'SPI_CLOCK_DIV64'],
                ['SPI_CLOCK_DIV128', 'SPI_CLOCK_DIV128']
            ]
        }
    ],
    style: 'arduino_block',
    tooltip: 'Sets the SPI clock divider relative to the system clock.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const setDataModeBlock = {
    type: SPINames.SET_DATA_MODE,
    message0: 'SPI Set data mode %1',
    args0: [
        {
            type: 'field_dropdown',
            name: 'MODE',
            options: [
                ['SPI_MODE0', 'SPI_MODE0'],
                ['SPI_MODE1', 'SPI_MODE1'],
                ['SPI_MODE2', 'SPI_MODE2'],
                ['SPI_MODE3', 'SPI_MODE3']
            ]
        }
    ],
    style: 'arduino_block',
    tooltip: 'Sets the SPI data mode (clock polarity and phase).',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const usingInterruptBlock = {
    type: SPINames.USING_INTERRUPT,
    message0: 'SPI Register interrupt %1',
    args0: [
        {
            type: 'input_value',
            name: 'INTERRUPT',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Configures SPI interrupt handling for safe operation with SPI devices in ISR.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

export const spi = defineBlocks([
    beginBlock,
    endBlock,
    transferBlock,
    setBitOrderBlock,
    setClockDividerBlock,
    setDataModeBlock,
    usingInterruptBlock
]);

/**
 * Activates dynamic block definitions for SPI if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
