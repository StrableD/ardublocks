import * as Blockly from 'blockly/core';

const doSetup = {
    type: 'do_setup',
    message0: 'Do setup',
    message1: '%1',
    args1: [
        {
            type: 'input_statement',
            name: 'DO_SETUP',
        },
    ],
    previousStatement: false,
    nextStatement: false,
    colour: 230,
    tooltip: 'Block that runs once at the start of the program.',
    helpUrl: '',
}

const startLoop = {
    type: 'start_loop',
    message0: 'Start loop',
    message1: '%1',
    args1: [
        {
            type: 'input_statement',
            name: 'LOOP_BODY',
        },
    ],
    "message2": "%1",
    "lastDummyAlign2": "RIGHT",
    "args2": [
        {
            "type": "field_image",
            "src": "./media/repeat.svg",
            "width": 24,
            "height": 24,
            "alt": "",
            "flipRtl": true
        }
    ],
    previousStatement: false,
    nextStatement: false,
    colour: 230,
    tooltip: 'Block that starts the main loop of the program.',
    helpUrl: '',
}

export const events = Blockly.common.createBlockDefinitionsFromJsonArray(
    [doSetup, startLoop]
)