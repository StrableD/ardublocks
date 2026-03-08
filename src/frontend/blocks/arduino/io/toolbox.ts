export const ioToolbox = {
    kind: 'category',
    name: 'IO',
    categorystyle: 'arduino_category',
    contents: [
        {
            kind: 'block',
            type: 'io_digital_read'
        },
        {
            kind: 'block',
            type: 'io_digital_write'
        },
        {
            kind: 'block',
            type: 'io_pin_mode'
        },
        {
            kind: 'block',
            type: 'io_analog_read'
        },
        {
            kind: 'block',
            type: 'io_analog_write'
        }
    ]
};
