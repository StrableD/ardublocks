import * as Blockly from 'blockly/core';
import { activate as activateProceduresToolbox } from '@/extensions/builtin/procedures/toolbox';
import { activate as activateVariablesToolbox } from '@/extensions/builtin/variables/toolbox';

describe('builtin toolbox callback activation', () => {
    it('registers the procedures flyout callback on activation', () => {
        const workspace = {
            registerToolboxCategoryCallback: jest.fn()
        } as unknown as Blockly.WorkspaceSvg;

        activateProceduresToolbox(workspace);

        expect(workspace.registerToolboxCategoryCallback).toHaveBeenCalledWith(
            'PROCEDURE_FLYOUT',
            expect.any(Function)
        );
    });

    it('registers the variables flyout callback on activation', () => {
        const workspace = {
            registerToolboxCategoryCallback: jest.fn()
        } as unknown as Blockly.WorkspaceSvg;

        activateVariablesToolbox(workspace);

        expect(workspace.registerToolboxCategoryCallback).toHaveBeenCalledWith(
            Blockly.Variables.CATEGORY_NAME,
            Blockly.Variables.internalFlyoutCategory
        );
    });
});