import { defineExtension } from '@/features/extensions/sdk';
import { time as generator } from './generator';
import { time as blocks } from './blocks';
import { time_toolbox as toolbox } from './toolbox';

export default defineExtension({
	contributes: {
		blocks,
		toolbox,
		generator: {
			arduino: generator
		}
	}
});
