import { ExtensionContext } from "@/features/extensions/sdk";

export const variablesToolbox = {
            kind: 'category',
            name: 'Variables',
            categorystyle: 'variable_category',
            custom: 'VARIABLE'
        };

const registerVariablesToolbox = function (ctx: ExtensionContext) {
    if (typeof (ctx.workspace as any).registerToolboxCategoryCallback === 'function') {
        (ctx.workspace as any).registerToolboxCategoryCallback(ctx.Blockly.Variables.CATEGORY_NAME, ctx.Blockly.Variables.internalFlyoutCategory);
    }
};

export const activate = function (ctx: ExtensionContext) {
    registerVariablesToolbox(ctx);
};