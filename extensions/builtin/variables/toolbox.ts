import type { ExtensionContext } from '@ardublocks/extensions/sdk';

export const variablesToolbox = {
    kind: 'category',
    name: 'Variables',
    categorystyle: 'variable_category',
    custom: 'VARIABLE'
};

const registerVariablesToolbox = (ctx: ExtensionContext) => {
    try {
        const category = ctx.Blockly?.Variables?.CATEGORY_NAME || 'VARIABLE';
        const callback = ctx.Blockly?.Variables?.internalFlyoutCategory || ctx.Blockly?.Variables?.flyoutCategory;
        if (callback && (!ctx.workspace.getToolboxCategoryCallback || !ctx.workspace.getToolboxCategoryCallback(category))) {
            ctx.workspace.registerToolboxCategoryCallback(category, callback);
        }
    } catch {
        // Ignore if already registered
    }
};

export const activate = (ctx: ExtensionContext) => {
    registerVariablesToolbox(ctx);
};
