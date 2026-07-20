import type { Block } from 'blockly';
import { Order } from '@/features/extensions/generators/builtin/arduino';
import { SerialNames } from './names';
import { BlockWithReturn, CodeGenerator } from '@/features';

const serialBegin = function (block: Block, generator: CodeGenerator) {
    const baudRate = generator.valueToCode(block, 'BAUD_RATE', Order.UNARY_POSTFIX);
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
    const message = generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX);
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
    const text = generator.valueToCode(block, 'VALUE', Order.UNARY_POSTFIX);
    const newline = block.getFieldValue('NEWLINE');
    const print_cmd = newline === 'TRUE' ? 'println' : 'print';
    const code = `Serial.${print_cmd}(${text});\n`;
    return code;
};

export const serial = {
    [SerialNames.BEGIN]: serialBegin,
    [SerialNames.END]: serialEnd,
    [SerialNames.PEEK]: serialPeek,
    [SerialNames.FLUSH]: serialFlush,
    [SerialNames.WRITE]: serialWrite,
    [SerialNames.AVAILABLE]: serialAvailable,
    [SerialNames.PRINT]: serialPrint
};
