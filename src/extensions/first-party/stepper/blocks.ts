import { DevicePin, PinType } from '@/contracts/types/Devices';
import { defineBlocks, ExtensionContext } from '@/features/extensions/sdk';
import type { default as Blockly } from 'blockly';
import { StepperNames } from './names';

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

function defineInitBlock(ctx: ExtensionContext) {
    return {
        init: function (this: Blockly.Block) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Initializes a Stepper motor instance with steps per revolution and pin connections.');

            this.appendValueInput('STEPS')
                .setCheck('Number')
                .appendField('Initialize Stepper')
                .appendField(new ctx.Blockly.FieldTextInput('myStepper'), 'VAR')
                .appendField('steps');

            this.appendDummyInput()
                .appendField('pins')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN1')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN2')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN3')
                .appendField(new ctx.Blockly.FieldDropdown(getPinOptions.bind(null, ctx, undefined)), 'PIN4');

            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
}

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
    setSpeedBlock,
    stepBlock
]);

export const activate = (ctx: ExtensionContext) => {
    ctx.Blockly.common.defineBlocks({
        [StepperNames.INIT]: defineInitBlock(ctx)
    });
};

