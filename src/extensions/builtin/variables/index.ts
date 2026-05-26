import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { variables as generator } from './generator';
import { variablesToolbox as toolbox, activate } from './toolbox';

const blocks = defineBlocks({});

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
