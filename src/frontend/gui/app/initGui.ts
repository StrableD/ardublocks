import * as Blockly from 'blockly';
import { events } from '../../blocks/common/events/blocks';
import { procedures } from '../../blocks/common/procedures/blocks';
import { forBlock as arduinoForBlock } from '../../blocks/common/generators/arduino/gen_arduino';
import { arduinoGenerator } from '../../blocks/generators/arduino';
import { save, load } from '../../serialization';
import { registerToolbox, toolbox } from '../../toolbox';
import { theme } from '../../blocks/theme';
import Prompt from './components/Prompt';

export default function initGui(opts: { blocklyEl: HTMLElement; codeEl: HTMLElement }) {
    Blockly.dialog.setPrompt(Prompt);

    Blockly.common.defineBlocks(events);
    Blockly.common.defineBlocks(procedures);
    Object.assign(arduinoGenerator.forBlock, arduinoForBlock);

    const ws = Blockly.inject(opts.blocklyEl, { toolbox, renderer: 'zelos', theme: theme });

    registerToolbox(ws);

    const runCode = () => {
        const code = arduinoGenerator.workspaceToCode(ws as Blockly.Workspace);
        opts.codeEl.textContent = code;
    };

    load(ws);
    runCode();

    ws.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent) return;
        save(ws);
    });

    ws.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || ws.isDragging()) return;
        runCode();
    });
}
