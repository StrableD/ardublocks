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

/**Types for a 'digitalRead' block */
type DigitalReadBlock = Blockly.Block & DigitalReadMutator;
interface DigitalReadMutator extends DigitalReadMutatorType {}
type DigitalReadMutatorType = typeof digitalRead;

const digitalRead = {
    init: function (this: DigitalReadBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Reads the value from a specified digital pin.');

        const pinOptions = getPinOptions(PinType.DIGITAL);
        if (pinOptions.length === 0) {
            pinOptions.push(['No digital pins available', '']);
        }

        const dropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!dropdown) throw new Error('Dropdown field could not be created.');
        this.appendDummyInput().appendField('read digital pin').appendField(dropdown, 'PIN');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    }
};

io['digitalRead'] = digitalRead;

/**Types for a 'digitalWrite' block */
type DigitalWriteBlock = Blockly.Block & DigitalWriteMutator;
interface DigitalWriteMutator extends DigitalWriteMutatorType {}
type DigitalWriteMutatorType = typeof digitalWrite;

const digitalWrite = {
    init: function (this: DigitalWriteBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Writes a HIGH or LOW value to a digital pin.');

        const pinOptions = getPinOptions(PinType.DIGITAL);
        if (pinOptions.length === 0) {
            pinOptions.push(['No digital pins available', '']);
        }

        const pinDropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

        const valueDropdown = new Blockly.FieldDropdown([
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW']
        ]);
        if (!valueDropdown) throw new Error('Value dropdown field could not be created.');

        this.appendDummyInput().appendField('write digital pin').appendField(pinDropdown, 'PIN').appendField('to').appendField(valueDropdown, 'VALUE');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    }
};

io['digitalWrite'] = digitalWrite;

/**Types for a 'pinMode' block */

type PinModeBlock = Blockly.Block & PinModeMutator;
interface PinModeMutator extends PinModeMutatorType {}
type PinModeMutatorType = typeof pinMode;

const pinMode = {
    init: function (this: PinModeBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Sets the mode of a specified digital pin.');

        const pinOptions = getPinOptions(PinType.DIGITAL);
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

io['pinMode'] = pinMode;

/**Types for a 'analogRead' block */
type AnalogReadBlock = Blockly.Block & AnalogReadMutator;
interface AnalogReadMutator extends AnalogReadMutatorType {}
type AnalogReadMutatorType = typeof analogRead;

const analogRead = {
    init: function (this: AnalogReadBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Reads the value from a specified analog pin.');

        const pinOptions = getPinOptions(PinType.ANALOG);
        if (pinOptions.length === 0) {
            pinOptions.push(['No analog pins available', '']);
        }

        const dropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!dropdown) throw new Error('Dropdown field could not be created.');
        this.appendDummyInput().appendField('read analog pin').appendField(dropdown, 'PIN');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    }
};

io['analogRead'] = analogRead;

/**Types for a 'analogWrite' block */
type AnalogWriteBlock = Blockly.Block & AnalogWriteMutator;
interface AnalogWriteMutator extends AnalogWriteMutatorType {}
type AnalogWriteMutatorType = typeof analogWrite;

const analogWrite = {
    init: function (this: AnalogWriteBlock) {
        this.setHelpUrl('');
        this.setStyle('arduino_block');
        this.setTooltip('Writes an analog value (PWM wave) to a pin.');

        const pinOptions = getPinOptions(PinType.PWM);
        if (pinOptions.length === 0) {
            pinOptions.push(['No PWM pins available', '']);
        }

        const pinDropdown = Blockly.fieldRegistry.fromJson({
            type: 'field_dropdown',
            options: pinOptions
        });
        if (!pinDropdown) throw new Error('Pin dropdown field could not be created.');

        this.appendDummyInput().appendField('write analog pin').appendField(pinDropdown, 'PIN').appendField('value').appendField(new Blockly.FieldNumber(0, 0, 255), 'VALUE');
        this.setPreviousStatement(true, null);
        this.setNextStatement(true, null);
    }
};

io['analogWrite'] = analogWrite;
