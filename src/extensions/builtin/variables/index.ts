import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { variables as generator } from './generator';
import { variablesToolbox as toolbox, activate as activateToolbox } from './toolbox';
import { typeInferenceChangeListener } from './typeInference';

const blocks = defineBlocks({});

const activate = function (ctx: any) {
    activateToolbox(ctx);
    ctx.workspace.addChangeListener((e: any) => typeInferenceChangeListener(e, ctx));
};

export default defineExtension({
	activate,
	contributes: {
		blocks,
		toolbox,
		generator: {
			arduino: generator
		}
	}
});
