import { ExtensionContext } from "@/features/extensions/sdk";

export const variablesToolbox = {
            kind: 'category',
            name: 'Variables',
            categorystyle: 'variable_category',
            custom: 'VARIABLE'
        };

const registerVariablesToolbox = function (ctx: ExtensionContext) {
    ctx.workspace.registerToolboxCategoryCallback(ctx.Blockly.Variables.CATEGORY_NAME, ctx.Blockly.Variables.internalFlyoutCategory);
};

export const activate = function (ctx: ExtensionContext) {
    registerVariablesToolbox(ctx);
};