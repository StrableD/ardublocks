import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { lists as arduinoGenerator } from './generator';
import { listsToolbox as toolbox } from './toolbox';

const blocks = defineBlocks([]);

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: arduinoGenerator
        }
    }
});
