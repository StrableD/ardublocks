import * as Blockly from 'blockly/core';

export const variablesToolbox = {
            kind: 'category',
            name: 'Variables',
            categorystyle: 'variable_category',
            custom: 'VARIABLE'
        };

export const registerVariablesToolbox = function (workspace: Blockly.WorkspaceSvg) {
    workspace.registerToolboxCategoryCallback(Blockly.Variables.CATEGORY_NAME, Blockly.Variables.internalFlyoutCategory);
};

export const activate = function (workspace: Blockly.WorkspaceSvg) {
    registerVariablesToolbox(workspace);
};