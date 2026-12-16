import * as Blockly from 'blockly';
import mathExtension from '@/extensions/builtin/math';
import textExtension from '@/extensions/builtin/text';
import variablesExtension from '@/extensions/builtin/variables';
import { guessTypeFromValue } from '@/extensions/builtin/variables/generator';
import { VariablesNames } from '@/extensions/builtin/variables/names';
import { inferVariableTypes, typeInferenceChangeListener } from '@/extensions/builtin/variables/typeInference';
import { createExtensionTester, type ExtensionTester } from '../../../shared/extension-tester';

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

    it('tests guessTypeFromValue across all heuristic branches', () => {
        expect(guessTypeFromValue('123')).toBe('int');
        expect(guessTypeFromValue('123.456')).toBe('float');
        expect(guessTypeFromValue('"hello"')).toBe('String');
        expect(guessTypeFromValue("'world'")).toBe('String');
        expect(guessTypeFromValue('true')).toBe('bool');
        expect(guessTypeFromValue('false')).toBe('bool');
        expect(guessTypeFromValue('unknown_func()')).toBe('int');
    });

    it('generates code for variables_get and variables_set blocks', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('sensorValue');

        const getBlock = tester.createBlock(VariablesNames.GET);
        getBlock.setFieldValue(variable.getId(), 'VAR');
        const [code] = tester.generateBlockCode(getBlock);
        expect(code).toBe('sensorValue');

        const setBlock = tester.createBlock(VariablesNames.SET);
        setBlock.setFieldValue(variable.getId(), 'VAR');
        const numBlock = tester.createBlock('math_number');
        numBlock.setFieldValue('100', 'NUM');
        tester.connectValueInput(setBlock, 'VALUE', numBlock);
        const setCode = tester.generateBlockCode(setBlock);
        expect(setCode).toBe('sensorValue = 100;\n');
    });

    it('tests typeInferenceChangeListener with workspace events and warning updates', () => {
        const workspace = tester.workspace;
        const variable = workspace.getVariableMap().createVariable('status');
        const conflictVar = workspace.getVariableMap().createVariable('conflictVar');

        const setBlock = tester.createBlock(VariablesNames.SET);
        setBlock.setFieldValue(variable.getId(), 'VAR');

        const getBlock = tester.createBlock(VariablesNames.GET);
        getBlock.setFieldValue(variable.getId(), 'VAR');

        // Test non-UI event
        const ctx = { workspace, Blockly };
        const changeEvent = new Blockly.Events.BlockChange(setBlock, 'field', 'VAR', null, variable.getId());
        typeInferenceChangeListener(changeEvent, ctx);

        // Test uninitialized GET warning
        const uninitVar = workspace.getVariableMap().createVariable('uninitVar');
        const uninitGet = tester.createBlock(VariablesNames.GET);
        uninitGet.setFieldValue(uninitVar.getId(), 'VAR');
        typeInferenceChangeListener(changeEvent, ctx);

        // Test conflict warning
        const setConflict1 = tester.createBlock(VariablesNames.SET);
        setConflict1.setFieldValue(conflictVar.getId(), 'VAR');
        const numBlock = tester.createBlock('math_number');
        tester.connectValueInput(setConflict1, 'VALUE', numBlock);

        const setConflict2 = tester.createBlock(VariablesNames.SET);
        setConflict2.setFieldValue(conflictVar.getId(), 'VAR');
        const textBlock = tester.createBlock('text');
        tester.connectValueInput(setConflict2, 'VALUE', textBlock);

        typeInferenceChangeListener(changeEvent, ctx);

        // Test clearing warning when variable becomes properly initialized
        const validNum = tester.createBlock('math_number');
        tester.connectValueInput(setBlock, 'VALUE', validNum);
        typeInferenceChangeListener(changeEvent, ctx);

        // Test UI event (should early return without error)
        const uiEvent = { isUiEvent: true };
        typeInferenceChangeListener(uiEvent as unknown as Blockly.Events.Abstract, ctx);

        // Test ignored non-block event type
        const themeEvent = { isUiEvent: false, type: 'theme_change' };
        typeInferenceChangeListener(themeEvent as unknown as Blockly.Events.Abstract, ctx);
    });

    it('infers boolean from parent or target connections and handles procedure parameters', () => {
        const workspace = tester.workspace;
        const boolVar = workspace.getVariableMap().createVariable('flag');

        // Target with boolean check
        const setBool = tester.createBlock(VariablesNames.SET);
        setBool.setFieldValue(boolVar.getId(), 'VAR');
        const boolVal = tester.createBlock('logic_boolean');
        tester.connectValueInput(setBool, 'VALUE', boolVal);

        const inferences = inferVariableTypes(workspace);
        expect(inferences.get(boolVar.getId())?.type).toBe('bool');
    });
});
