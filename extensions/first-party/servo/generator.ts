import type { Block } from 'blockly';
import type { BlockWithReturn, CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { ServoNames } from './names';

const servoAttach = function (block: Block, generator: CodeGenerator): string {
    generator._includes['servo'] = '#include <Servo.h>';
    const varName = block.getFieldValue('VAR') || 'myServo';
    generator._definitions[`servo_${varName}`] = `Servo ${varName};`;

    const pinCode = block.getInput('PIN') ? generator.valueToCode(block, 'PIN', Order.UNARY_POSTFIX) : '';
    const pinField = block.getFieldValue('PIN');
    const pin = pinCode || pinField || '9';

    return `${varName}.attach(${pin});\n`;
};

const servoWrite = function (block: Block, generator: CodeGenerator): string {
    generator._includes['servo'] = '#include <Servo.h>';
    const varName = block.getFieldValue('VAR') || 'myServo';
    generator._definitions[`servo_${varName}`] = `Servo ${varName};`;

    const angleCode = block.getInput('ANGLE') ? generator.valueToCode(block, 'ANGLE', Order.UNARY_POSTFIX) : '';
    const angleField = block.getFieldValue('ANGLE');
    const angle = angleCode || angleField || '90';

    return `${varName}.write(${angle});\n`;
};

const servoRead = function (block: Block, _generator: CodeGenerator): BlockWithReturn {
    const varName = block.getFieldValue('VAR') || 'myServo';
    return [`${varName}.read()`, Order.UNARY_POSTFIX];
};

const servoDetach = function (block: Block, _generator: CodeGenerator): string {
    const varName = block.getFieldValue('VAR') || 'myServo';
    return `${varName}.detach();\n`;
};

const servoWriteMicroseconds = function (block: Block, generator: CodeGenerator): string {
    const varName = block.getFieldValue('VAR') || 'myServo';
    const msCode = block.getInput('MICROSECONDS') ? generator.valueToCode(block, 'MICROSECONDS', Order.UNARY_POSTFIX) : '';
    const msField = block.getFieldValue('MICROSECONDS');
    const ms = msCode || msField || '1500';

    return `${varName}.writeMicroseconds(${ms});\n`;
};


export const servo = {
    [ServoNames.ATTACH]: servoAttach,
    [ServoNames.WRITE]: servoWrite,
    [ServoNames.READ]: servoRead,
    [ServoNames.DETACH]: servoDetach,
    [ServoNames.WRITE_MICROSECONDS]: servoWriteMicroseconds
};
