import { defineBlocks, ExtensionContext } from '@/features/extensions/sdk';
import { StepperNames } from './names';

const initBlock = {
    type: StepperNames.INIT,
    message0: 'Initialize Stepper %1 steps %2 pins %3 %4 %5 %6',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myStepper'
        },
        {
            type: 'field_input',
            name: 'STEPS',
            text: '200'
        },
        {
            type: 'field_input',
            name: 'PIN1',
            text: '8'
        },
        {
            type: 'field_input',
            name: 'PIN2',
            text: '9'
        },
        {
            type: 'field_input',
            name: 'PIN3',
            text: '10'
        },
        {
            type: 'field_input',
            name: 'PIN4',
            text: '11'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Initializes a Stepper motor instance with steps per revolution and pin connections.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const setSpeedBlock = {
    type: StepperNames.SET_SPEED,
    message0: 'Stepper %1 set speed %2 rpm',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myStepper'
        },
        {
            type: 'input_value',
            name: 'SPEED',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Sets the motor speed in RPMs (revolutions per minute).',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const stepBlock = {
    type: StepperNames.STEP,
    message0: 'Stepper %1 step %2 steps',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myStepper'
        },
        {
            type: 'input_value',
            name: 'STEPS',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Turns the motor a specified number of steps.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

export const stepper = defineBlocks([
    initBlock,
    setSpeedBlock,
    stepBlock
]);

/**
 * Activates dynamic block definitions for Stepper if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
