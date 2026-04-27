import { Names } from '@/platform/frontend/blocks/names'

export const ioToolbox = {
    kind: 'category',
    name: 'IO',
    categorystyle: 'arduino_category',
    contents: [
        {
            kind: 'block',
            type: Names.Arduino.IO.DIGITAL_READ
        },
        {
            kind: 'block',
            type: Names.Arduino.IO.DIGITAL_WRITE
        },
        {
            kind: 'block',
            type: Names.Arduino.IO.PIN_MODE
        },
        {
            kind: 'block',
            type: Names.Arduino.IO.ANALOG_READ
        },
        {
            kind: 'block',
            type: Names.Arduino.IO.ANALOG_WRITE
        }
    ]
};
