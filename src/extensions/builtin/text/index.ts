import { defineBlocks, defineExtension } from '@/features/extensions/sdk';
import { text as generator } from './generator';
import { textToolbox as toolbox } from './toolbox';

const blocks = defineBlocks({});

export default defineExtension({
	contributes: {
		blocks,
		toolbox,
		generator: {
			arduino: generator
		}
	}
});
