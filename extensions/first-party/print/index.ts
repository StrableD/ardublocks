import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { print as blocks, activate as blockActivate } from './blocks';
import { printToolbox as toolbox } from './toolbox';
import { print as generator } from './generator';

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
