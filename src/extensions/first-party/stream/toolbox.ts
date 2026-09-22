import { StreamNames } from './names';

export const streamToolbox = {
    kind: 'category',
    name: 'Stream',
    categorystyle: 'arduino_category',
    contents: Object.values(StreamNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
