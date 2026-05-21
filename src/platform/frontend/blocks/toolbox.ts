import * as Blockly from 'blockly/core';
import { FrontendExtensionRuntime } from '@/features/extensions/frontend';

export const toolbox = {
    kind: 'categoryToolbox',
    contents: []
};

export const registerToolbox = function (workspace: Blockly.WorkspaceSvg, language?: string) {
    const activeLanguage = language || 'arduino';
    const additionalToolbox = FrontendExtensionRuntime.getInstance().getToolboxCategories(activeLanguage);
    const newContents = [...toolbox.contents, ...additionalToolbox];
    const newToolbox = {
        ...toolbox,
        contents: newContents
    };
    workspace.updateToolbox(newToolbox);
};
