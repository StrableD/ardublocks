import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { text as generator } from './generator';
import { textToolbox as toolbox } from './toolbox';

const blocks = defineBlocks({});

// DISCUSSION: Should we add character operations?

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    }
});
