import type { Block } from 'blockly';
import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { WireNames } from './names';

const wireBegin = function (block: Block, generator: CodeGenerator): string {
    generator._includes['wire'] = '#include <Wire.h>';
    const addressCode = block.getInput('ADDRESS') ? generator.valueToCode(block, 'ADDRESS', Order.UNARY_POSTFIX) : '';
    const fieldValue = block.getFieldValue('ADDRESS');
    const address = addressCode || (fieldValue !== null && fieldValue !== undefined ? fieldValue.trim() : '');

    if (address) {
        return `Wire.begin(${address});\n`;
    }
    return 'Wire.begin();\n';
};

const wireRequestFrom = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const addressCode = block.getInput('ADDRESS') ? generator.valueToCode(block, 'ADDRESS', Order.UNARY_POSTFIX) : '';
    const addressField = block.getFieldValue('ADDRESS');
    const address = addressCode || addressField || '0';

    const quantityCode = block.getInput('QUANTITY') ? generator.valueToCode(block, 'QUANTITY', Order.UNARY_POSTFIX) : '';
    const quantityField = block.getFieldValue('QUANTITY');
    const quantity = quantityCode || quantityField || '1';

    return [`Wire.requestFrom(${address}, ${quantity})`, Order.UNARY_POSTFIX];
};

const wireBeginTransmission = function (block: Block, generator: CodeGenerator): string {
    const addressCode = block.getInput('ADDRESS') ? generator.valueToCode(block, 'ADDRESS', Order.UNARY_POSTFIX) : '';
    const addressField = block.getFieldValue('ADDRESS');
    const address = addressCode || addressField || '0';

    return `Wire.beginTransmission(${address});\n`;
};

const wireEndTransmission = function (block: Block, _generator: CodeGenerator): string {
    const stop = block.getFieldValue('STOP');
    if (stop === 'FALSE' || stop === false) {
        return 'Wire.endTransmission(false);\n';
    }
    return 'Wire.endTransmission();\n';
};

const wireWrite = function (block: Block, generator: CodeGenerator): string {
    const valueCode = block.getInput('VALUE') ? generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX) : '';
    const valueField = block.getFieldValue('VALUE');
    const value = valueCode || (valueField !== null && valueField !== undefined ? generator.quote(valueField) : '0');

    return `Wire.write(${value});\n`;
};


const wireAvailable = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    return ['Wire.available()', Order.UNARY_POSTFIX];
};

const wireRead = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    return ['Wire.read()', Order.UNARY_POSTFIX];
};

export const wire = {
    [WireNames.BEGIN]: wireBegin,
    [WireNames.REQUEST_FROM]: wireRequestFrom,
    [WireNames.BEGIN_TRANSMISSION]: wireBeginTransmission,
    [WireNames.END_TRANSMISSION]: wireEndTransmission,
    [WireNames.WRITE]: wireWrite,
    [WireNames.AVAILABLE]: wireAvailable,
    [WireNames.READ]: wireRead
};
