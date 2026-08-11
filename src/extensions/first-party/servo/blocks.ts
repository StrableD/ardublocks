import { defineBlocks, ExtensionContext } from '@/features/extensions/sdk';
import { ServoNames } from './names';

const attachBlock = {
    type: ServoNames.ATTACH,
    message0: 'Attach Servo %1 to pin %2',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        },
        {
            type: 'input_value',
            name: 'PIN'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Attaches a Servo motor instance to a specific pin.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const writeBlock = {
    type: ServoNames.WRITE,
    message0: 'Servo %1 write angle %2',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        },
        {
            type: 'input_value',
            name: 'ANGLE',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Writes a value in degrees (0 to 180) to the servo motor.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const readBlock = {
    type: ServoNames.READ,
    message0: 'Servo %1 read angle',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Reads the current angle of the servo (0 to 180 degrees).',
    helpUrl: ''
};

const detachBlock = {
    type: ServoNames.DETACH,
    message0: 'Detach Servo %1',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Detaches the servo motor variable from its pin.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const writeMicrosecondsBlock = {
    type: ServoNames.WRITE_MICROSECONDS,
    message0: 'Servo %1 write microseconds %2',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        },
        {
            type: 'input_value',
            name: 'MICROSECONDS',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Writes pulse width in microseconds directly to the servo.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

export const servo = defineBlocks([
    attachBlock,
    writeBlock,
    readBlock,
    detachBlock,
    writeMicrosecondsBlock
]);

/**
 * Activates dynamic block definitions for Servo if needed.
 * @param _ctx Extension context
 */
export const activate = (_ctx: ExtensionContext) => {
    // Static block definitions registered via defineBlocks above
};
