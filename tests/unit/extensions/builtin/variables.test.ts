import { createExtensionTester, ExtensionTester } from '../../../shared/extension-tester';
import variablesExtension from '../../../../src/extensions/builtin/variables';
import mathExtension from '../../../../src/extensions/builtin/math';
import textExtension from '../../../../src/extensions/builtin/text';
import { VariablesNames } from '../../../../src/extensions/builtin/variables/names';

import { inferVariableTypes } from '../../../../src/extensions/builtin/variables/typeInference';

describe('Variables Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(variablesExtension, 'variables');
        await tester.activateExtension(mathExtension, 'math');
        await tester.activateExtension(textExtension, 'text');
    });

    afterEach(async () => {
        await tester.deactivateExtension('text');
        await tester.deactivateExtension('math');
        await tester.deactivateExtension('variables');
        tester.dispose();
    });

    it('infers float for Number blocks', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('myVar');
        
        const setBlock = tester.createBlock(VariablesNames.SET);
        setBlock.setFieldValue(variable.getId(), 'VAR');
        
        const numBlock = tester.createBlock('math_number');
        numBlock.setFieldValue('42.5', 'NUM');
        
        tester.connectValueInput(setBlock, 'VALUE', numBlock);
        
        const inferences = inferVariableTypes(workspace);
        expect(inferences.get(variable.getId())?.type).toBe('float');
        
        const code = tester.generateWorkspaceCode();
        expect(code).toContain('myVar = 42.5;');
    });

    it('adds warning on type conflict', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('myVar');
        
        const setBlock1 = tester.createBlock(VariablesNames.SET);
        setBlock1.setFieldValue(variable.getId(), 'VAR');
        const numBlock = tester.createBlock('math_number');
        tester.connectValueInput(setBlock1, 'VALUE', numBlock);
        
        const setBlock2 = tester.createBlock(VariablesNames.SET);
        setBlock2.setFieldValue(variable.getId(), 'VAR');
        const textBlock = tester.createBlock('text');
        tester.connectValueInput(setBlock2, 'VALUE', textBlock);
        
        const inferences = inferVariableTypes(workspace);
        expect(inferences.get(variable.getId())?.conflict).toBe(true);
    });

    it('adds warning on uninitialized variable', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('myVar');
        
        const getBlock = tester.createBlock(VariablesNames.GET);
        getBlock.setFieldValue(variable.getId(), 'VAR');
        
        const inferences = inferVariableTypes(workspace);
        expect(inferences.get(variable.getId())?.uninitialized).toBe(true);
    });
});
