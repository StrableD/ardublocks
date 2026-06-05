import { defineExtension } from '@/features/extensions/sdk';
import { events as blocks } from './blocks';
import { eventToolbox as toolbox } from './toolbox';
import { events as arduinoGenerator } from './generator';

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: arduinoGenerator
        }
    }
});
