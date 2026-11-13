import type { Block } from 'blockly';
import type { CodeGenerator } from '@ardublocks/extensions/generators';
import { Order } from '@ardublocks/extensions/generators/builtin';
import { StepperNames } from './names';

const stepperInit = function (block: Block, generator: CodeGenerator): string {
    generator._includes['stepper'] = '#include <Stepper.h>';
    const varName = block.getFieldValue('VAR') || 'myStepper';

    const steps = generator.valueToCode(block, 'STEPS', Order.UNARY_POSTFIX) || '200';
    const pin1Code = block.getInput('PIN1') ? generator.valueToCode(block, 'PIN1', Order.UNARY_POSTFIX) : '';
    const pin1Field = block.getFieldValue('PIN1');
    const pin1 = pin1Code || pin1Field || '8';

    const pin2Code = block.getInput('PIN2') ? generator.valueToCode(block, 'PIN2', Order.UNARY_POSTFIX) : '';
    const pin2Field = block.getFieldValue('PIN2');
    const pin2 = pin2Code || pin2Field || '9';

    const pin3Code = block.getInput('PIN3') ? generator.valueToCode(block, 'PIN3', Order.UNARY_POSTFIX) : '';
    const pin3Field = block.getFieldValue('PIN3');
    const pin3 = pin3Code || pin3Field || '10';

    const pin4Code = block.getInput('PIN4') ? generator.valueToCode(block, 'PIN4', Order.UNARY_POSTFIX) : '';
    const pin4Field = block.getFieldValue('PIN4');
    const pin4 = pin4Code || pin4Field || '11';

    generator._definitions[`stepper_${varName}`] = `Stepper ${varName}(${steps}, ${pin1}, ${pin2}, ${pin3}, ${pin4});`;

    return '';
};

const stepperSetSpeed = function (block: Block, generator: CodeGenerator): string {
    generator._includes['stepper'] = '#include <Stepper.h>';
    const varName = block.getFieldValue('VAR') || 'myStepper';

    const speedCode = generator.valueToCode(block, 'SPEED', Order.UNARY_POSTFIX);
    const speedField = block.getFieldValue('SPEED');
    const speed = speedCode || speedField || '60';

    return `${varName}.setSpeed(${speed});\n`;
};

const stepperStep = function (block: Block, generator: CodeGenerator): string {
    generator._includes['stepper'] = '#include <Stepper.h>';
    const varName = block.getFieldValue('VAR') || 'myStepper';

    const stepsCode = generator.valueToCode(block, 'STEPS', Order.UNARY_POSTFIX);
    const stepsField = block.getFieldValue('STEPS');
    const steps = stepsCode || stepsField || '100';

    return `${varName}.step(${steps});\n`;
};

export const stepper = {
    [StepperNames.INIT]: stepperInit,
    [StepperNames.SET_SPEED]: stepperSetSpeed,
    [StepperNames.STEP]: stepperStep
};
