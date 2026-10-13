import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { stepper as blocks, activate as blockActivate } from './blocks';
import { stepperToolbox as toolbox } from './toolbox';
import { stepper as generator } from './generator';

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
