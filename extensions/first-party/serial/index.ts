import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, serial as blocks } from './blocks';
import { serial as generator } from './generator';
import { serialToolbox as toolbox } from './toolbox';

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
