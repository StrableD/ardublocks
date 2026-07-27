import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { loops as arduinoGenerator } from './generator';
import { loopsToolbox as toolbox } from './toolbox';

const blocks = defineBlocks([]);
const generator = {
    arduino: arduinoGenerator
};

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator
    }
});
