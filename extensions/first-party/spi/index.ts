import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, spi as blocks } from './blocks';
import { spi as generator } from './generator';
import { spiToolbox as toolbox } from './toolbox';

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
