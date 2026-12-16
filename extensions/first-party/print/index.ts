import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, print as blocks } from './blocks';
import { print as generator } from './generator';
import { printToolbox as toolbox } from './toolbox';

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
