import { PrintNames } from './names';

export const printToolbox = {
    kind: 'category',
    name: 'Print',
    categorystyle: 'arduino_category',
    contents: Object.values(PrintNames).map(name => ({
        kind: 'block',
        type: name
    }))
};
