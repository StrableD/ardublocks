import * as Blockly from 'blockly/core';
import { events } from './common/events/blocks';
import { procedures } from './common/procedures/blocks';
import { io } from './arduino/io/blocks';
import { arduinoGenerator } from './generators/arduino';
import { forBlock as arduinoCommonForBlock } from './common/generators/arduino/gen_arduino';
import { forBlock as arduinoSpecificForBlock } from './arduino/generators/arduino/gen_arduino';
import { registerToolbox, toolbox } from './toolbox';
import { theme } from './theme';
import { load, save } from './serialization';

const blocks = Object.assign({}, events, procedures, io);

Blockly.common.defineBlocks(blocks);

type SetupWorkspaceOpts = {
    blocklyElement: HTMLElement;
    codeElement: HTMLElement;
    blocklyOptions?: Blockly.BlocklyOptions;
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};
export function setupWorkspace(options: SetupWorkspaceOpts): Blockly.WorkspaceSvg {
    Blockly.dialog.setPrompt(options.promptCallback);

    Object.assign(arduinoGenerator.forBlock, arduinoCommonForBlock, arduinoSpecificForBlock);

    const workspace = Blockly.inject(options.blocklyElement, {
        toolbox: toolbox,
        renderer: 'zelos',
        theme: theme,
        media: 'media/',
        sounds: true,
        ...options.blocklyOptions
    });

    registerToolbox(workspace);

    const runCode = () => {
        const code = arduinoGenerator.workspaceToCode(workspace as Blockly.Workspace);
        options.codeElement.textContent = code;
    };

    load(workspace);
    runCode();

    workspace.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent) return;
        save(workspace);
    });

    workspace.addChangeListener((e: Blockly.Events.Abstract) => {
        if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || workspace.isDragging()) return;
        runCode();
    });

    return workspace;
}
