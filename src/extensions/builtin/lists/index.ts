import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { listsToolbox as toolbox } from './toolbox';
import { lists as arduinoGenerator } from './generator';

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
