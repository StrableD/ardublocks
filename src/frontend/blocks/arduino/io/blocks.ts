/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable no-use-before-define */
import * as Blockly from 'blockly/core';
import { DeviceRegistry } from '../../../devices/common/DeviceRegistry';
import { DevicePin, PinType } from '../../../devices/common/definition';
import { Blocks } from 'blockly/core';

export const io: typeof Blocks = {};

function getPinOptions(type?: PinType): [string, string][] {
    let pins: DevicePin[] = [];
    if (!type) {
        pins = DeviceRegistry.getAllPins();
    } else {
        pins = DeviceRegistry.getPinByType(type);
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
const commonIOBlock = {
    _pinOptions: [['No digital pins available', '']] as [string, string][],

    getPinOptions: function (this: CommonIOBlock) {
        return getPinOptions(this._pinType);
    },

    onchange: function (this: CommonIOBlock, event: Blockly.Events.Abstract) {
        if (event.type === Blockly.Events.SELECTED) {
            const pinOptions = this.getPinOptions();
            if (pinOptions.length === 0) pinOptions.push(['No digital pins available', '']);
            if (arrayEquals(pinOptions, this._pinOptions)) return; // No change in options, do not update dropdown
            this._pinOptions = pinOptions;
            const pinField = this.getField('PIN') as Blockly.FieldDropdown | null;
            pinField?.setOptions(this._pinOptions);
        }
    }
};

/**Types for a 'digitalRead' block */
type DigitalReadBlock = CommonIOBlock;

const digitalRead = {
    ...commonIOBlock,

    _pinType: PinType.DIGITAL,
    
    init: function (this: DigitalReadBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Reads the value from a specified digital pin.');

        const pinOptions = this.getPinOptions();
        if (pinOptions.length === 0) {
            pinOptions.push(['No digital pins available', '']);
        }

        const dropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!dropdown) throw new Error('Dropdown field could not be created.');
        this.appendDummyInput().appendField('read digital pin').appendField(dropdown, 'PIN');
        this.setOutput(true, 'Number');
    }
};

io['io_digital_read'] = digitalRead;

/**Types for a 'digitalWrite' block */
type DigitalWriteBlock = CommonIOBlock;

const digitalWrite = {
    ...commonIOBlock,
    
    _pinType: PinType.DIGITAL,

    init: function (this: DigitalWriteBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Writes a HIGH or LOW value to a digital pin.');

        this._pinOptions = this.getPinOptions();
        if (this._pinOptions.length === 0) this._pinOptions.push(['No digital pins available', '']);

        const pinDropdown = new Blockly.FieldDropdown(this._pinOptions);
        if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

        const valueDropdown = new Blockly.FieldDropdown([
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW']
        ]);
        if (!valueDropdown) throw new Error('Value dropdown field could not be created.');

        this.appendDummyInput().appendField('write digital pin').appendField(pinDropdown, 'PIN').appendField('to').appendField(valueDropdown, 'VALUE');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    },
};

io['io_digital_write'] = digitalWrite;

/**Types for a 'pinMode' block */

type PinModeBlock = CommonIOBlock;

const pinMode = {
    ...commonIOBlock,
    
    _pinType: PinType.DIGITAL,

    init: function (this: PinModeBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Sets the mode of a specified digital pin.');

        const pinOptions = this.getPinOptions();
        if (pinOptions.length === 0) {
            pinOptions.push(['No digital pins available', '']);
        }

        const pinDropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

        const modeDropdown = new Blockly.FieldDropdown([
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

io['io_pin_mode'] = pinMode;

/**Types for a 'analogRead' block */
type AnalogReadBlock = CommonIOBlock;

const analogRead = {
    ...commonIOBlock,

    _pinType: PinType.ANALOG,

    init: function (this: AnalogReadBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Reads the value from a specified analog pin.');

        const pinOptions = this.getPinOptions();
        if (pinOptions.length === 0) {
            pinOptions.push(['No analog pins available', '']);
        }

        const dropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!dropdown) throw new Error('Dropdown field could not be created.');
        this.appendDummyInput().appendField('read analog pin').appendField(dropdown, 'PIN');
        this.setOutput(true, 'Number');
    }
};

io['io_analog_read'] = analogRead;

/**Types for a 'analogWrite' block */
type AnalogWriteBlock = CommonIOBlock;

const analogWrite = {
    ...commonIOBlock,
    
    _pinType: PinType.PWM,

    init: function (this: AnalogWriteBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Writes an analog value (PWM wave) to a pin.');

        const pinOptions = this.getPinOptions();
        if (pinOptions.length === 0) {
            pinOptions.push(['No PWM pins available', '']);
        }

        const pinDropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

        this.appendDummyInput()
            .appendField('write analog pin')
            .appendField(pinDropdown, 'PIN')
            .appendField('value')
            .appendField(new Blockly.FieldNumber(0, 0, 255), 'VALUE');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    }
};

io['io_analog_write'] = analogWrite;
