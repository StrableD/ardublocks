import { ServoNames } from './names';

export const servoToolbox = {
    kind: 'category',
    name: 'Servo',
    categorystyle: 'arduino_category',
    contents: Object.values(ServoNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
