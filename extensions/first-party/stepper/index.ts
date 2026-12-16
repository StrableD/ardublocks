import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, stepper as blocks } from './blocks';
import { stepper as generator } from './generator';
import { stepperToolbox as toolbox } from './toolbox';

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
