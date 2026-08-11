import { DevicePin, PinType } from '@/contracts/types/Devices';
import { defineBlocks, ExtensionContext } from '@/features/extensions/sdk';
import type { default as Blockly } from 'blockly';
import { IONames } from './names';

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

function arrayEquals<T>(a: T[], b: T[]): boolean {
    if (a === b) return true;
    if (a.length !== b.length) return false;
    if (a === null || b === null) return false;
    if (a[0] instanceof Array) {
        return a.every((val, index) => arrayEquals(val as unknown[], b[index] as unknown[]));
    }
    return a.every((val, index) => val === b[index]);
}

type CommonIOBlock = Blockly.Block & {
    _pinOptions: [string, string][];
    _pinType: PinType;
    getPinOptions: () => [string, string][];
    onchange: (event: Blockly.Events.Abstract) => void;
};
function defineIOBlocks(ctx: ExtensionContext) {
    const commonIOBlock = {
        _pinOptions: [['No digital pins available', '']] as [string, string][],

        getPinOptions: function (this: CommonIOBlock) {
            return getPinOptions(ctx, this._pinType);
        },

        onchange: function (this: CommonIOBlock, event: Blockly.Events.Abstract) {
            if (event.type === ctx.Blockly.Events.SELECTED) {
                const pinOptions = this.getPinOptions();
                if (arrayEquals(pinOptions, this._pinOptions)) return; // No change in options, do not update dropdown
                this._pinOptions = pinOptions;
                const pinField = this.getField('PIN') as Blockly.FieldDropdown | null;
                pinField?.setOptions(this._pinOptions);
            }
        }
    };
    return commonIOBlock;
}

/**Types for a 'digitalRead' block */
type DigitalReadBlock = CommonIOBlock;

function defineDigitalReadBlock(ctx: ExtensionContext) {
    const digitalRead = {
        ...defineIOBlocks(ctx),

        _pinType: PinType.DIGITAL,

        init: function (this: DigitalReadBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Reads the value from a specified digital pin.');

            this._pinOptions = this.getPinOptions();

            const dropdown = ctx.Blockly.fieldRegistry.fromJson({
                type: 'field_dropdown',
                options: this._pinOptions
            });
            if (!dropdown) throw new Error('Dropdown field could not be created.');
            this.appendDummyInput().appendField('read digital pin').appendField(dropdown, 'PIN');
            this.setOutput(true, 'Number');
        }
    };
    return digitalRead;
}

/**Types for a 'digitalWrite' block */
type DigitalWriteBlock = CommonIOBlock;

function defineDigitalWriteBlock(ctx: ExtensionContext) {
    const digitalWrite = {
        ...defineIOBlocks(ctx),

        _pinType: PinType.DIGITAL,

        init: function (this: DigitalWriteBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Writes a HIGH or LOW value to a digital pin.');

            this._pinOptions = this.getPinOptions();

            const pinDropdown = new ctx.Blockly.FieldDropdown(this._pinOptions);
            if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

            const valueDropdown = new ctx.Blockly.FieldDropdown([
                ['HIGH', 'HIGH'],
                ['LOW', 'LOW']
            ]);
            if (!valueDropdown) throw new Error('Value dropdown field could not be created.');

            this.appendDummyInput().appendField('write digital pin').appendField(pinDropdown, 'PIN').appendField('to').appendField(valueDropdown, 'VALUE');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
    return digitalWrite;
}

/**Types for a 'pinMode' block */

type PinModeBlock = CommonIOBlock;

function definePinModeBlock(ctx: ExtensionContext) {
    const pinMode = {
        ...defineIOBlocks(ctx),

        _pinType: PinType.DIGITAL,

        init: function (this: PinModeBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Sets the mode of a specified digital pin.');

            this._pinOptions = this.getPinOptions();

            const pinDropdown = ctx.Blockly.fieldRegistry.fromJson({
                type: 'field_dropdown',
                options: this._pinOptions
            });
            if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

            const modeDropdown = new ctx.Blockly.FieldDropdown([
                ['INPUT', 'INPUT'],
                ['OUTPUT', 'OUTPUT'],
                ['INPUT_PULLUP', 'INPUT_PULLUP']
            ]);
            if (!modeDropdown) throw new Error('Mode dropdown field could not be created.');

            this.appendDummyInput().appendField('set pin').appendField(pinDropdown, 'PIN').appendField('mode to').appendField(modeDropdown, 'MODE');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
    return pinMode;
}

/**Types for a 'analogRead' block */
type AnalogReadBlock = CommonIOBlock;

function defineAnalogReadBlock(ctx: ExtensionContext) {
    const analogRead = {
        ...defineIOBlocks(ctx),

        _pinType: PinType.ANALOG,

        init: function (this: AnalogReadBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Reads the value from a specified analog pin.');

            this._pinOptions = this.getPinOptions();

            const dropdown = ctx.Blockly.fieldRegistry.fromJson({
                type: 'field_dropdown',
                options: this._pinOptions
            });
            if (!dropdown) throw new Error('Dropdown field could not be created.');
            this.appendDummyInput().appendField('read analog pin').appendField(dropdown, 'PIN');
            this.setOutput(true, 'Number');
        }
    };
    return analogRead;
}

/**Types for a 'analogWrite' block */
type AnalogWriteBlock = CommonIOBlock;

function defineAnalogWriteBlock(ctx: ExtensionContext) {
    const analogWrite = {
        ...defineIOBlocks(ctx),

        _pinType: PinType.PWM,

        init: function (this: AnalogWriteBlock) {
            this.setHelpUrl('');
            this.setStyle('arduino_block');
            this.setTooltip('Writes an analog value (PWM wave) to a pin.');

            this._pinOptions = this.getPinOptions();

            const pinDropdown = ctx.Blockly.fieldRegistry.fromJson({
                type: 'field_dropdown',
                options: this._pinOptions
            });
            if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

            this.appendDummyInput()
                .appendField('write analog pin')
                .appendField(pinDropdown, 'PIN')
                .appendField('value')
                .appendField(new ctx.Blockly.FieldNumber(0, 0, 255), 'VALUE');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
        }
    };
    return analogWrite;
}

export const io = defineBlocks({});
export const activate = (ctx: ExtensionContext) => {
    const blocks: {
        [key: string]: unknown;
    } = {};
    blocks[IONames.DIGITAL_READ] = defineDigitalReadBlock(ctx);
    blocks[IONames.DIGITAL_WRITE] = defineDigitalWriteBlock(ctx);
    blocks[IONames.PIN_MODE] = definePinModeBlock(ctx);
    blocks[IONames.ANALOG_READ] = defineAnalogReadBlock(ctx);
    blocks[IONames.ANALOG_WRITE] = defineAnalogWriteBlock(ctx);
    ctx.Blockly.common.defineBlocks(blocks);
};
