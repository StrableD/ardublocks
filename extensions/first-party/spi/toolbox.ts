import { SPINames } from './names';

export const spiToolbox = {
    kind: 'category',
    name: 'SPI',
    categorystyle: 'arduino_category',
    contents: Object.values(SPINames).map(name => ({
        kind: 'block',
        type: name
    }))
};
