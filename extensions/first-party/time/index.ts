import { defineExtension } from '@ardublocks/extensions/sdk';
import { time as blocks } from './blocks';
import { time as generator } from './generator';
import { time_toolbox as toolbox } from './toolbox';

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    }
});
