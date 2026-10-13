import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { servo as blocks, activate as blockActivate } from './blocks';
import { servoToolbox as toolbox } from './toolbox';
import { servo as generator } from './generator';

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
