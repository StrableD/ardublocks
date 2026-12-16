import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import type { Block } from 'blockly';
import { SPINames } from './names';

const spiBegin = (_block: Block, generator: CodeGenerator): string => {
    generator._includes.spi = '#include <SPI.h>';
    return 'SPI.begin();\n';
};

const spiEnd = (_block: Block, _generator: CodeGenerator): string => 'SPI.end();\n';

const spiTransfer = (block: Block, generator: CodeGenerator): BlockWithReturn => {
    const value = (block.getInput('VALUE') ? generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX) : '') || '0';
    return [`SPI.transfer(${value})`, Order.UNARY_POSTFIX];
};

const spiSetBitOrder = (block: Block, _generator: CodeGenerator): string => {
    const order = block.getFieldValue('ORDER') || 'MSBFIRST';
    return `SPI.setBitOrder(${order});\n`;
};

const spiSetClockDivider = (block: Block, _generator: CodeGenerator): string => {
    const divider = block.getFieldValue('DIVIDER') || 'SPI_CLOCK_DIV4';
    return `SPI.setClockDivider(${divider});\n`;
};

const spiSetDataMode = (block: Block, _generator: CodeGenerator): string => {
    const mode = block.getFieldValue('MODE') || 'SPI_MODE0';
    return `SPI.setDataMode(${mode});\n`;
};

const spiUsingInterrupt = (block: Block, generator: CodeGenerator): string => {
    const interruptCode = block.getInput('INTERRUPT') ? generator.valueToCode(block, 'INTERRUPT', Order.UNARY_POSTFIX) : '';
    const fieldValue = block.getFieldValue('INTERRUPT');
    const interrupt = interruptCode || (fieldValue !== null && fieldValue !== undefined ? fieldValue : '0');
    return `SPI.usingInterrupt(${interrupt});\n`;
};

export const spi = {
    [SPINames.BEGIN]: spiBegin,
    [SPINames.END]: spiEnd,
    [SPINames.TRANSFER]: spiTransfer,
    [SPINames.SET_BIT_ORDER]: spiSetBitOrder,
    [SPINames.SET_CLOCK_DIVIDER]: spiSetClockDivider,
    [SPINames.SET_DATA_MODE]: spiSetDataMode,
    [SPINames.USING_INTERRUPT]: spiUsingInterrupt
};
