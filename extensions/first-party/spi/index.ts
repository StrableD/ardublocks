import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { spi as blocks, activate as blockActivate } from './blocks';
import { spiToolbox as toolbox } from './toolbox';
import { spi as generator } from './generator';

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
