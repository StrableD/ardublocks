import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { math as arduinoGenerator } from './generator';
import { mathToolbox as toolbox } from './toolbox';

const blocks = defineBlocks([]);
const generator = {
    arduino: arduinoGenerator
};

// DISCUSSION: Should we add Bit and Byte operations?

export default defineExtension({
    contributes: {
        blocks,
        generator,
        toolbox
    }
});
