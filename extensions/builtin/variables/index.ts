import { defineBlocks, defineExtension } from '@ardublocks/extensions/sdk';
import { variables as generator } from './generator';
import { activate, variablesToolbox as toolbox } from './toolbox';

const blocks = defineBlocks({});

export default defineExtension({
    activate,
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    }
});
