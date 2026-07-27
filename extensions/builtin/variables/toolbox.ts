import type { ExtensionContext } from '@ardublocks/extensions/sdk';

export const variablesToolbox = {
    kind: 'category',
    name: 'Variables',
    categorystyle: 'variable_category',
    custom: 'VARIABLE'
};

const registerVariablesToolbox = (ctx: ExtensionContext) => {
    ctx.workspace.registerToolboxCategoryCallback(ctx.Blockly.Variables.CATEGORY_NAME, ctx.Blockly.Variables.internalFlyoutCategory);
};

export const activate = (ctx: ExtensionContext) => {
    registerVariablesToolbox(ctx);
};
