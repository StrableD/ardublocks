import type { CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import type { Block } from 'blockly';
import { PrintNames } from './names';

const printPrint = (block: Block, generator: CodeGenerator): string => {
    const target = block.getFieldValue('TARGET') || 'Serial';
    const valueCode = generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX);
    const fieldValue = block.getFieldValue('VALUE');
    const value = valueCode || (fieldValue !== null && fieldValue !== undefined ? generator.quote(fieldValue) : '""');
    const format = block.getFieldValue('FORMAT');

    if (format && format !== 'NONE') {
        return `${target}.print(${value}, ${format});\n`;
    }
    return `${target}.print(${value});\n`;
};

const printPrintln = (block: Block, generator: CodeGenerator): string => {
    const target = block.getFieldValue('TARGET') || 'Serial';
    const valueCode = generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX);
    const fieldValue = block.getFieldValue('VALUE');
    const value = valueCode || (fieldValue !== null && fieldValue !== undefined ? generator.quote(fieldValue) : '');
    const format = block.getFieldValue('FORMAT');

    if (format && format !== 'NONE') {
        return `${target}.println(${value}, ${format});\n`;
    }
    if (value) {
        return `${target}.println(${value});\n`;
    }
    return `${target}.println();\n`;
};

const printWrite = (block: Block, generator: CodeGenerator): string => {
    const target = block.getFieldValue('TARGET') || 'Serial';
    const valueCode = generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX);
    const fieldValue = block.getFieldValue('VALUE');
    const value = valueCode || (fieldValue !== null && fieldValue !== undefined ? generator.quote(fieldValue) : '0');

    return `${target}.write(${value});\n`;
};

export const print = {
    [PrintNames.PRINT]: printPrint,
    [PrintNames.PRINTLN]: printPrintln,
    [PrintNames.WRITE]: printWrite
};
