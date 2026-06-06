import { TimeNames } from "./names";


export const time_toolbox = {
    kind: 'category',
    name: 'Time',
    categorystyle: 'arduino_category',
    contents: [
        {
            kind: 'block',
            type: TimeNames.DELAY
        },
        {
            kind: 'block',
            type: TimeNames.DELAY_MICROSECONDS
        },
        {
            kind: 'block',
            type: TimeNames.MILLIS
        },
        {
            kind: 'block',
            type: TimeNames.MICROS
        }
    ]
};
