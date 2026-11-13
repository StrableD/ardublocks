import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { serial as blocks, activate as blockActivate } from './blocks';
import { serialToolbox as toolbox } from './toolbox';
import { serial as generator } from './generator';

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
