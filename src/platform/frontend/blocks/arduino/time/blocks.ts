import * as Blockly from 'blockly/core';
import { Names } from '@/platform/frontend/blocks/names'

const delay = {
    type: Names.Arduino.Time.DELAY,
    message0: 'Delay %1 milliseconds',
    args0: [
        {
            type: 'input_value',
            name: 'DURATION',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Block that delays the program for a specified number of milliseconds.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const delay_microseconds = {
    type: Names.Arduino.Time.DELAY_MICROSECONDS,
    message0: 'Delay %1 microseconds',
    args0: [
        {
            type: 'input_value',
            name: 'DURATION',
            check: 'Number'
        }
    ],
    style: 'arduino_block',
    tooltip: 'Block that delays the program for a specified number of microseconds.',
    helpUrl: '',
    previousStatement: null,
    nextStatement: null
};

const millis = {
    type: Names.Arduino.Time.MILLIS,
    message0: 'Get milliseconds since start',
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Block that gets the number of milliseconds since the program started.',
    helpUrl: ''
};

const micros = {
    type: Names.Arduino.Time.MICROS,
    message0: 'Get microseconds since start',
    output: 'Number',
    style: 'arduino_block',
    tooltip: 'Block that gets the number of microseconds since the program started.',
    helpUrl: ''
};

export const time = Blockly.common.createBlockDefinitionsFromJsonArray([delay, delay_microseconds, millis, micros]);
