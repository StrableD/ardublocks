import type { WorkspaceSvg } from 'blockly';
import { ProcedureNames } from './names';

export const proceduresToolbox = {
    kind: 'category',
    name: 'Functions',
    categorystyle: 'procedure_category',
    custom: 'PROCEDURE_FLYOUT'
};

const procedureFlyoutCallback = (workspace: WorkspaceSvg) => {
    const blockList = [];
    blockList.push({
        kind: 'block',
        type: ProcedureNames.PROCEDURE_DEFINITION
    });
    for (const model of workspace.getProcedureMap().getProcedures()) {
        blockList.push({
            kind: 'block',
            type: ProcedureNames.PROCEDURE_CALL,
            extraState: {
                name: model.getName(),
                params: model.getParameters().map(p => p.getName())
            }
        });
    }
    return blockList;
};

export const registerProcedureToolbox = (workspace: WorkspaceSvg) => {
    try {
        if (!workspace.getToolboxCategoryCallback || !workspace.getToolboxCategoryCallback('PROCEDURE_FLYOUT')) {
            workspace.registerToolboxCategoryCallback('PROCEDURE_FLYOUT', procedureFlyoutCallback);
        }
    } catch {
        // Ignore if already registered
    }
};
