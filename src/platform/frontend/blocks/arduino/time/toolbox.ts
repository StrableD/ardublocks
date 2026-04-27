import { Names } from '@/platform/frontend/blocks/names'

export const time_toolbox = {
    kind: 'category',
    name: 'Time',
    categorystyle: 'arduino_category',
    contents: [
        {
            kind: 'block',
            type: Names.Arduino.Time.DELAY
        },
        {
            kind: 'block',
            type: Names.Arduino.Time.DELAY_MICROSECONDS
        },
        {
            kind: 'block',
            type: Names.Arduino.Time.MILLIS
        },
        {
            kind: 'block',
            type: Names.Arduino.Time.MICROS
        }
    ]
};
