import { WireNames } from './names';

export const wireToolbox = {
    kind: 'category',
    name: 'Wire',
    categorystyle: 'arduino_category',
    contents: Object.values(WireNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
