import { SerialNames } from './names';

export const serialToolbox = {
    kind: 'category',
    name: 'Serial',
    categorystyle: 'arduino_category',
    contents: Object.values(SerialNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
