import * as Blockly from 'blockly';
import { Names } from '@/platform/frontend/blocks/names'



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
        type: Names.Common.Procedures.PROCEDURE_DEFINITION,
    });
    for (const model of workspace.getProcedureMap().getProcedures()) {
        blockList.push({
            kind: 'block',
            type: Names.Common.Procedures.PROCEDURE_CALL,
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
