import { defineBlocks, type ExtensionContext, type DevicePin, PinType } from '@ardublocks/extensions/sdk';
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
            this.setTooltip('%{BKY_SERVO_ATTACH_TOOLTIP}');

            this.appendDummyInput()
                .appendField(ctx.Blockly.Msg['SERVO_ATTACH_TITLE'] || 'Attach Servo')
                .appendField(new ctx.Blockly.FieldTextInput('myServo'), 'VAR')
                .appendField(ctx.Blockly.Msg['SERVO_ATTACH_TO_PIN'] || 'to pin')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
}

const writeBlock = {
    type: ServoNames.WRITE,
    message0: '%{BKY_SERVO_WRITE_MSG}',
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
    tooltip: '%{BKY_SERVO_WRITE_TOOLTIP}',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const readBlock = {
    type: ServoNames.READ,
    message0: '%{BKY_SERVO_READ_MSG}',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        }
    ],
    output: 'Number',
    style: 'arduino_block',
    tooltip: '%{BKY_SERVO_READ_TOOLTIP}',
    helpUrl: ''
};

const detachBlock = {
    type: ServoNames.DETACH,
    message0: '%{BKY_SERVO_DETACH_MSG}',
    args0: [
        {
            type: 'field_input',
            name: 'VAR',
            text: 'myServo'
        }
    ],
    style: 'arduino_block',
    tooltip: '%{BKY_SERVO_DETACH_TOOLTIP}',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const writeMicrosecondsBlock = {
    type: ServoNames.WRITE_MICROSECONDS,
    message0: '%{BKY_SERVO_WRITE_US_MSG}',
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
    tooltip: '%{BKY_SERVO_WRITE_US_TOOLTIP}',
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
