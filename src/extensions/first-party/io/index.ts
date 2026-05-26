import { defineExtension } from '@/features/extensions/sdk';
import { io as generator } from './generator';
import { io as blocks } from './blocks';
import { ioToolbox as toolbox } from './toolbox';

export default defineExtension({
	contributes: {
		blocks,
		toolbox,
		generator: {
			arduino: generator
		}
	}
});
