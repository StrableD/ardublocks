import * as Blockly from 'blockly/core';

const delay = {
    type: 'time_delay',
    message0: 'Delay %1 milliseconds',
    args0: [
        {
            type: 'input_value',
            name: 'DELAY_TIME',
            check: 'Number'
        }
    ],
    style: 'arduino_blocks',
    tooltip: 'Block that delays the program for a specified number of milliseconds.',
    helpUrl: ''
};

const delay_microseconds = {
    type: 'time_delay_microseconds',
    message0: 'Delay %1 microseconds',
    args0: [
        {
            type: 'input_value',
            name: 'DELAY_TIME_US',
            check: 'Number'
        }
    ],
    style: 'arduino_blocks',
    tooltip: 'Block that delays the program for a specified number of microseconds.',
    helpUrl: ''
};

const millis = {
    type: 'time_millis',
    message0: 'Get milliseconds since start',
    output: 'Number',
    style: 'arduino_blocks',
    tooltip: 'Block that gets the number of milliseconds since the program started.',
    helpUrl: ''
};

const micros = {
    type: 'time_micros',
    message0: 'Get microseconds since start',
    output: 'Number',
    style: 'arduino_blocks',
    tooltip: 'Block that gets the number of microseconds since the program started.',
    helpUrl: ''
};

export const time = Blockly.common.createBlockDefinitionsFromJsonArray([delay, delay_microseconds, millis, micros]);
