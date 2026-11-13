import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { wire as blocks, activate as blockActivate } from './blocks';
import { wireToolbox as toolbox } from './toolbox';
import { wire as generator } from './generator';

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
