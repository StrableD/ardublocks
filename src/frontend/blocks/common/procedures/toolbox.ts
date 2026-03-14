import * as Blockly from 'blockly';



export const proceduresToolbox = {
    kind: 'category',
    name: 'Functions',
    categorystyle: 'procedure_category',
    custom: 'PROCEDURE_FLYOUT'
};

const procedureFlyoutCallback = function (workspace: Blockly.WorkspaceSvg) {
    const blockList = [];
    blockList.push({
        kind: 'block',
        type: 'procedures_custom_def'
    });
    for (const model of workspace.getProcedureMap().getProcedures()) {
        blockList.push({
            kind: 'block',
            type: 'procedures_custom_call',
            extraState: {
                name: model.getName(),
                params: model.getParameters().map(p => p.getName())
            }
        });
    }
    return blockList;
};

export const registerProcedureToolbox = function (workspace: Blockly.WorkspaceSvg) {
    workspace.registerToolboxCategoryCallback('PROCEDURE_FLYOUT', procedureFlyoutCallback);
};
