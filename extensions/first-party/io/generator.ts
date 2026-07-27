import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import type { Block } from 'blockly';
import { IONames } from './names';

function normalizePin(pin: string | null | undefined) {
    return pin && pin !== '__no_device__' ? pin : '';
}

const digitalRead = (block: Block, _generator: CodeGenerator): BlockWithReturn => {
    const pin = normalizePin(block.getFieldValue('PIN'));
    if (!pin) {
        return ['', Order.UNARY_POSTFIX];
    }
    const code = `digitalRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const digitalWrite = (block: Block, _generator: CodeGenerator) => {
    const pin = normalizePin(block.getFieldValue('PIN'));
    const value = block.getFieldValue('VALUE');
    if (!pin) {
        return '';
    }

    const code = `digitalWrite(${pin}, ${value});\n`;
    return code;
};

const pinMode = (block: Block, _generator: CodeGenerator) => {
    const pin = normalizePin(block.getFieldValue('PIN'));
    const mode = block.getFieldValue('MODE');
    if (!pin) {
        return '';
    }

    const code = `pinMode(${pin}, ${mode});\n`;
    return code;
};

const analogRead = (block: Block, _generator: CodeGenerator): BlockWithReturn => {
    const pin = normalizePin(block.getFieldValue('PIN'));
    const code = `analogRead(${pin})`;
    return [code, Order.UNARY_POSTFIX];
};

const analogWrite = (block: Block, _generator: CodeGenerator) => {
    const pin = normalizePin(block.getFieldValue('PIN'));
    const value = block.getFieldValue('VALUE');
    if (!pin) {
        return '';
    }

    const code = `analogWrite(${pin}, ${value});\n`;
    return code;
};

export const io = {
    [IONames.DIGITAL_READ]: digitalRead,
    [IONames.DIGITAL_WRITE]: digitalWrite,
    [IONames.PIN_MODE]: pinMode,
    [IONames.ANALOG_READ]: analogRead,
    [IONames.ANALOG_WRITE]: analogWrite
};
