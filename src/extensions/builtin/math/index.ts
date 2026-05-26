import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { math as arduinoGenerator } from './generator';
import { mathToolbox as toolbox } from './toolbox';

const blocks = defineBlocks([]);
const generator = {
    arduino: arduinoGenerator
}

export default defineExtension({
    contributes: {
        blocks,
        generator,
        toolbox
    }
})