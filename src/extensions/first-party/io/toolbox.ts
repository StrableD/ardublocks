import { IONames } from "./names";


export const ioToolbox = {
    kind: 'category',
    name: 'IO',
    categorystyle: 'arduino_category',
    contents: [
        {
            kind: 'block',
            type: IONames.DIGITAL_READ
        },
        {
            kind: 'block',
            type: IONames.DIGITAL_WRITE
        },
        {
            kind: 'block',
            type: IONames.PIN_MODE
        },
        {
            kind: 'block',
            type: IONames.ANALOG_READ
        },
        {
            kind: 'block',
            type: IONames.ANALOG_WRITE
        }
    ]
};
