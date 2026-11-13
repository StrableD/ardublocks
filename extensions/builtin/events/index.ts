import { defineExtension } from '@ardublocks/extensions/sdk';
import { events as blocks } from './blocks';
import { events as arduinoGenerator } from './generator';
import { eventToolbox as toolbox } from './toolbox';

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: arduinoGenerator
        }
    }
});
