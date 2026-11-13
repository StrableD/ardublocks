import type { Block } from 'blockly';
import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { SerialNames } from './names';

const serialBegin = function (block: Block, generator: CodeGenerator) {
    const baudRate = generator.valueToCode(block, 'BAUD_RATE', Order.UNARY_POSTFIX) || '9600';
    const code = `Serial.begin(${baudRate});\n`;
    return code;
};

const serialEnd = function (_block: Block, _generator: CodeGenerator) {
    return 'Serial.end();\n';
};

const serialPeek = function (_block: Block, _generator: CodeGenerator): BlockWithReturn {
    return ['Serial.peek()', Order.UNARY_POSTFIX];
};

const serialFlush = function (_block: Block, _generator: CodeGenerator) {
    return 'Serial.flush();\n';
};

const serialWrite = function (block: Block, generator: CodeGenerator) {
    const hasInput = Boolean(block.getInput('VALUE'));
    const message = (hasInput ? generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX) : '') || generator.quote(block.getFieldValue('VALUE') || '0');
    const code = `Serial.write(${message});\n`;
    return code;
};

const serialAvailable = function (block: Block, _generator: CodeGenerator): BlockWithReturn | null {
    const type = block.getFieldValue('TYPE');

    switch (type) {
        case 'PORT':
            return ['Serial', Order.ATOMIC];
        case 'READ':
            return ['Serial.available()', Order.UNARY_POSTFIX];
        case 'WRITE':
            return ['Serial.availableForWrite()', Order.UNARY_POSTFIX];
        default:
            return null;
    }
};

const serialPrint = function (block: Block, generator: CodeGenerator) {
    const hasInput = Boolean(block.getInput('VALUE'));
    const valueCode = hasInput ? generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX) : '';
    const fieldValue = block.getFieldValue('VALUE');
    const text = valueCode || (fieldValue !== null && fieldValue !== undefined ? generator.quote(fieldValue) : '""');
    const newline = block.getFieldValue('NEWLINE');
    const print_cmd = newline === 'TRUE' || newline === true ? 'println' : 'print';
    const code = `Serial.${print_cmd}(${text});\n`;
    return code;
};


const serialRead = function (block: Block, generator: CodeGenerator): BlockWithReturn | string {
    const type = block.getFieldValue('TYPE');

    if (type === 'INT') {
        return ['Serial.read()', Order.UNARY_POSTFIX];
    } else if (type === 'STRING') {
        const until = block.getFieldValue('UNTIL');
        const terminator = block.getFieldValue('TERMINATOR');
        if (until === 'TRUE' && terminator !== null && terminator !== undefined) {
            return [`Serial.readStringUntil(${generator.quote(terminator)})`, Order.UNARY_POSTFIX];
        }
        return ['Serial.readString()', Order.UNARY_POSTFIX];
    } else if (type === 'BYTES' || type === 'BYTE') {
        const buffer = block.getFieldValue('BUFFER') || 'buffer';
        const length = block.getFieldValue('LENGTH') || '0';
        const until = block.getFieldValue('UNTIL');
        const terminator = block.getFieldValue('TERMINATOR');
        if (until === 'TRUE' && terminator !== null && terminator !== undefined) {
            return `Serial.readBytesUntil(${generator.quote(terminator)}, ${buffer}, ${length});\n`;
        }
        return `Serial.readBytes(${buffer}, ${length});\n`;
    }

    return ['Serial.read()', Order.UNARY_POSTFIX];
};

const serialParse = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const type = block.getFieldValue('TYPE');
    if (type === 'FLOAT') {
        return ['Serial.parseFloat()', Order.UNARY_POSTFIX];
    }
    return ['Serial.parseInt()', Order.UNARY_POSTFIX];
};

const serialFind = function (block: Block, generator: CodeGenerator): BlockWithReturn {
    const target = block.getFieldValue('TARGET') || '';
    const until = block.getFieldValue('UNTIL');
    const terminator = block.getFieldValue('TERMINATOR');

    if (until === 'TRUE' && terminator !== null && terminator !== undefined) {
        return [`Serial.findUntil(${generator.quote(target)}, ${generator.quote(terminator)})`, Order.UNARY_POSTFIX];
    }
    return [`Serial.find(${generator.quote(target)})`, Order.UNARY_POSTFIX];
};

export const serial = {
    [SerialNames.BEGIN]: serialBegin,
    [SerialNames.END]: serialEnd,
    [SerialNames.PEEK]: serialPeek,
    [SerialNames.FLUSH]: serialFlush,
    [SerialNames.WRITE]: serialWrite,
    [SerialNames.AVAILABLE]: serialAvailable,
    [SerialNames.PRINT]: serialPrint,
    [SerialNames.READ]: serialRead,
    [SerialNames.PARSE]: serialParse,
    [SerialNames.FIND]: serialFind
};

