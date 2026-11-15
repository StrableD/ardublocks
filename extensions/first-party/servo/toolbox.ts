import { ServoNames } from './names';

export const servoToolbox = {
    kind: 'category',
    name: '%{BKY_SERVO_CATEGORY}',
    categorystyle: 'arduino_category',
    contents: Object.values(ServoNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
