import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, wire as blocks } from './blocks';
import { wire as generator } from './generator';
import { wireToolbox as toolbox } from './toolbox';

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
