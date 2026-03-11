import Prompt from './components/Prompt';
import { setupWorkspace } from '@/frontend/blocks/blocks';

export default function initGui(opts: { blocklyEl: HTMLElement; codeEl: HTMLElement }) {
    
    const _ws = setupWorkspace({
        blocklyElement: opts.blocklyEl,
        codeElement: opts.codeEl,
        promptCallback: Prompt
    });
}
