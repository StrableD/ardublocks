import { DevicePin, PinType } from '@/contracts/types/Devices';
import { defineBlocks, ExtensionContext } from '@/features/extensions/sdk';
import type { default as Blockly } from 'blockly';
import { ServoNames } from './names';

function getPinOptions(ctx: ExtensionContext, type?: PinType): [string, string][] {
    let pins: DevicePin[] = ctx.services.device.getCurrentDevice()?.getPins() || [];
    if (type) {
        pins = pins.filter(pin => pin.type.includes(type));
    }
    if (pins.length === 0) {
        return [['Select a board first', '__no_device__']];
    }

    return pins.map(pin => [pin.label || String(pin.pinId), String(pin.pinId)]);
}

function defineAttachBlock(ctx: ExtensionContext) {
    return {
        init: function (this: Blockly.Block) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Attaches a Servo motor instance to a specific pin.');

            this.appendDummyInput()
                .appendField('Attach Servo')
                .appendField(new ctx.Blockly.FieldTextInput('myServo'), 'VAR')
                .appendField('to pin')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
}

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
    writeBlock,
    readBlock,
    detachBlock,
    writeMicrosecondsBlock
]);

/**
 * Activates dynamic block definitions for Servo.
 * @param ctx Extension context
 */
export const activate = (ctx: ExtensionContext) => {
    ctx.Blockly.common.defineBlocks({
        [ServoNames.ATTACH]: defineAttachBlock(ctx)
    });
};
