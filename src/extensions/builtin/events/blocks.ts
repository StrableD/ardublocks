import * as Blockly from 'blockly/core';
import { EventNames } from './names'

const doSetup = {
    type: EventNames.SETUP,
    message0: 'Do setup',
    message1: '%1',
    args1: [
        {
            type: 'input_statement',
            name: 'DO_SETUP'
        }
    ],
    style: 'event_blocks',
    tooltip: 'Block that runs once at the start of the program.',
    helpUrl: ''
};

const startLoop = {
    type: EventNames.LOOP,
    message0: 'Start loop',
    message1: '%1',
    args1: [
        {
            type: 'input_statement',
            name: 'LOOP_BODY'
        }
    ],
    message2: '%1',
    lastDummyAlign2: 'RIGHT',
    args2: [
        {
            type: 'field_image',
            src: './media/repeat.svg',
            width: 24,
            height: 24,
            alt: '',
            flipRtl: true
        }
    ],
    style: 'event_blocks',
    tooltip: 'Block that starts the main loop of the program.',
    helpUrl: ''
};

export const events = Blockly.common.createBlockDefinitionsFromJsonArray([doSetup, startLoop]);
