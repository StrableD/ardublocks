import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { stream as blocks, activate as blockActivate } from './blocks';
import { streamToolbox as toolbox } from './toolbox';
import { stream as generator } from './generator';

const activate = (ctx: ExtensionContext) => {
    blockActivate(ctx);
};

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    },
    activate
});
