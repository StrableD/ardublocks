import { procedures as arduinoGenerator } from './generator';
import { proceduresToolbox as toolbox, registerProcedureToolbox } from './toolbox';
import { procedures as blocks, activateBlocks } from './blocks';
import { defineExtension, ExtensionContext } from '@/features/extensions/sdk';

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
