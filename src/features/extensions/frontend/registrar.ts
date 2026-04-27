import * as Blockly from 'blockly/core';
import type { BlockDefinition, FrontendExtensionContribution } from './types';

/**
 * Applies frontend extension contributions to Blockly.
 */
/**
 * Registers block definitions into Blockly.
 */
export function registerBlocks(blocks: Record<string, BlockDefinition>): void {
    Blockly.common.defineBlocks(blocks);
}

/**
 * Updates a workspace toolbox with extension additions.
 */
export function registerToolbox(workspace: Blockly.WorkspaceSvg, toolbox: Blockly.utils.toolbox.ToolboxInfo, contribution: FrontendExtensionContribution): void {
    const additions = contribution.toolboxCategories ?? [];
    workspace.updateToolbox({
        ...toolbox,
        contents: [...toolbox.contents, ...additions]
    });
}