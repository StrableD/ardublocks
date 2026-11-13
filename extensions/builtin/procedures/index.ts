import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activateBlocks, procedures as blocks } from './blocks';
import { procedures as arduinoGenerator } from './generator';
import { registerProcedureToolbox, proceduresToolbox as toolbox } from './toolbox';

const activate = (ctx: ExtensionContext) => {
    activateBlocks(ctx);
    registerProcedureToolbox(ctx.workspace);
};
const generator = {
    arduino: arduinoGenerator
};

export default defineExtension({
    activate,
    contributes: {
        generator,
        blocks,
        toolbox
    }
});
