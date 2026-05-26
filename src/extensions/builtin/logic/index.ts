import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { logic as arduinoGenerator } from './generator';
import { logicToolbox as toolbox } from './toolbox';

const blocks = defineBlocks([]);

export default defineExtension({
    contributes: {
        toolbox,
        blocks,
        generator: {
            arduino: arduinoGenerator
        }
    }
});
