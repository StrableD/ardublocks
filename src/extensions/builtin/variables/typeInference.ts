import type { Workspace } from 'blockly';
import type { default as Blockly } from 'blockly';
import { VariablesNames } from './names';

export interface VariableInference {
    type: string;
    conflict: boolean;
    uninitialized: boolean;
}

const DEFAULT_TYPE = 'int';

export function inferVariableTypes(workspace: Workspace): Map<string, VariableInference> {
    const inferences = new Map<string, VariableInference>();
    const variables = workspace.getVariableMap().getAllVariables();
    const allBlocks = workspace.getAllBlocks(false);

    for (const variable of variables) {
        const varId = variable.getId();
        
        // Find all variables_set blocks for this variable
        const setBlocks = allBlocks.filter(b => b.type === VariablesNames.SET && b.getFieldValue('VAR') === varId);
        
        if (setBlocks.length === 0) {
            inferences.set(varId, { type: DEFAULT_TYPE, conflict: false, uninitialized: true });
            continue;
        }

        let inferredType: string | null = null;
        let conflict = false;

        for (const block of setBlocks) {
            const targetBlock = block.getInputTargetBlock('VALUE');
            let blockType = DEFAULT_TYPE;
            
            if (targetBlock && targetBlock.outputConnection) {
                const check = targetBlock.outputConnection.getCheck();
                if (check) {
                    if (check.includes('Number')) {
                        blockType = 'float';
                    } else if (check.includes('String') || check.includes('Text')) {
                        blockType = 'String';
                    } else if (check.includes('Boolean')) {
                        blockType = 'bool';
                    }
                }
            }

            if (inferredType === null) {
                inferredType = blockType;
            } else if (inferredType !== blockType) {
                conflict = true;
                break;
            }
        }

        inferences.set(varId, { 
            type: conflict ? DEFAULT_TYPE : (inferredType || DEFAULT_TYPE), 
            conflict, 
            uninitialized: false 
        });
    }

    return inferences;
}

export function typeInferenceChangeListener(event: Blockly.Events.Abstract, ctx: any) {
    if (event.isUiEvent) return;
    
    // Only run on relevant block events (create, delete, change, move)
    if (event.type !== ctx.Blockly.Events.BLOCK_CREATE && 
        event.type !== ctx.Blockly.Events.BLOCK_DELETE && 
        event.type !== ctx.Blockly.Events.BLOCK_CHANGE && 
        event.type !== ctx.Blockly.Events.BLOCK_MOVE) {
        return;
    }

    const workspace = ctx.workspace;
    const inferences = inferVariableTypes(workspace);
    const allBlocks = workspace.getAllBlocks(false);

    for (const block of allBlocks) {
        if (block.type === VariablesNames.SET || block.type === VariablesNames.GET) {
            const varId = block.getFieldValue('VAR');
            const inference = inferences.get(varId);
            
            if (inference) {
                if (inference.conflict) {
                    block.setWarningText(`Type conflict: Variable '${workspace.getVariableById(varId)?.name}' is assigned values of different types. Arduino requires a single static type.`);
                } else if (inference.uninitialized && block.type === VariablesNames.GET) {
                    block.setWarningText(`Warning: Variable '${workspace.getVariableById(varId)?.name}' is used but never assigned. Defaulting to '${DEFAULT_TYPE}'.`);
                } else {
                    block.setWarningText(null); // Clear warning
                }
            }
        }
    }
}
