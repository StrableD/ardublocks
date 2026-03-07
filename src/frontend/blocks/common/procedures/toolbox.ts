import * as Blockly from 'blockly';



export const procedures_toolbox = {
    kind: 'category',
    name: 'Functions',
    categorystyle: 'procedure_category',
    custom: 'PROCEDURE_FLYOUT'
};

const procedureFlyoutCallback = function (workspace: Blockly.WorkspaceSvg) {
    const blockList = [];
    blockList.push({
        kind: 'block',
        type: 'procedures_def'
    });
    for (const model of workspace.getProcedureMap().getProcedures()) {
        blockList.push({
            kind: 'block',
            type: 'procedures_call',
            extraState: {
                id: model.getId()
            }
        });
    }
    return blockList;
};

export const registerProcedureToolbox = function (workspace: Blockly.WorkspaceSvg) {
    workspace.registerToolboxCategoryCallback('PROCEDURE_FLYOUT', procedureFlyoutCallback);
};
