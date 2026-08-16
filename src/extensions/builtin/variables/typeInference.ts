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

    const parameterVarIds = new Set<string>();
    const procedureBlocks = allBlocks.filter(b => b.type === 'procedures_defnoreturn' || b.type === 'procedures_defreturn');
    for (const pBlock of procedureBlocks) {
        const varModels = pBlock.getVarModels();
        for (const v of varModels) {
            parameterVarIds.add(v.getId());
        }
    }

    for (const variable of variables) {
        const varId = variable.getId();
        
        const isSetBlock = (b: Blockly.Block) => {
            return (b.type === VariablesNames.SET || 
                    b.type === 'math_change' || 
                    b.type === 'controls_for' || 
                    b.type === 'controls_forEach');
        };
        const setBlocks = allBlocks.filter(b => isSetBlock(b) && b.getFieldValue('VAR') === varId);
        const getBlocks = allBlocks.filter(b => b.type === VariablesNames.GET && b.getFieldValue('VAR') === varId);
        
        let inferredType: string | null = null;
        let conflict = false;

        const analyzeCheck = (check: string[] | null) => {
            if (!check) return null;
            if (check.includes('Number')) return 'float';
            if (check.includes('String') || check.includes('Text')) return 'String';
            if (check.includes('Boolean')) return 'bool';
            return null;
        };

        for (const block of setBlocks) {
            const targetBlock = block.getInputTargetBlock('VALUE');
            if (targetBlock && targetBlock.outputConnection) {
                const blockType = analyzeCheck(targetBlock.outputConnection.getCheck());
                if (blockType !== null) {
                    if (inferredType === null) {
                        inferredType = blockType;
                    } else if (inferredType !== blockType) {
                        conflict = true;
                    }
                }
            }
        }

        for (const block of getBlocks) {
            const parentConnection = block.outputConnection?.targetConnection;
            if (parentConnection) {
                const blockType = analyzeCheck(parentConnection.getCheck());
                if (blockType !== null) {
                    if (inferredType === null) {
                        inferredType = blockType;
                    } else if (inferredType !== blockType) {
                        conflict = true;
                    }
                }
            }
        }

        inferences.set(varId, { 
            type: conflict ? DEFAULT_TYPE : (inferredType || DEFAULT_TYPE), 
            conflict, 
            uninitialized: setBlocks.length === 0 && !parameterVarIds.has(varId)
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
    
    // Annotate variables with inferred types safely without breaking VariableMap
    for (const variable of workspace.getVariableMap().getAllVariables()) {
        const inference = inferences.get(variable.getId());
        if (inference) {
            (variable as any).arduinoType = inference.conflict ? DEFAULT_TYPE : (inference.type || DEFAULT_TYPE);
        }
    }

    for (const block of allBlocks) {
        if (block.type === VariablesNames.SET || block.type === VariablesNames.GET) {
            const varId = block.getFieldValue('VAR');
            const inference = inferences.get(varId);
            
            if (inference) {
                if (inference.conflict) {
                    const msg = `Type conflict: Variable '${workspace.getVariableMap().getVariableById(varId)?.name}' is assigned or used as different types. Arduino requires a single static type.`;
                    if ((block as any)._ardublocks_warning !== msg) {
                        block.setWarningText(msg);
                        block.setTooltip(msg);
                        (block as any)._ardublocks_warning = msg;
                    }
                } else if (inference.uninitialized && block.type === VariablesNames.GET) {
                    const msg = `Warning: Variable '${workspace.getVariableMap().getVariableById(varId)?.name}' is used but never assigned. Defaulting to '${DEFAULT_TYPE}'.`;
                    if ((block as any)._ardublocks_warning !== msg) {
                        block.setWarningText(msg);
                        block.setTooltip(msg);
                        (block as any)._ardublocks_warning = msg;
                    }
                } else {
                    if ((block as any)._ardublocks_warning !== null) {
                        block.setWarningText(null); // Clear warning
                        block.setTooltip(''); // Clear tooltip
                        (block as any)._ardublocks_warning = null;
                    }
                }
            }
        }
    }
}
