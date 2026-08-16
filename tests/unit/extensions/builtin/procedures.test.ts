import { createExtensionTester, ExtensionTester } from '@tests/shared/extension-tester';
import proceduresExtension from '@/extensions/builtin/procedures';
import { ProcedureNames } from '@/extensions/builtin/procedures/names';
import * as Blockly from 'blockly';

describe('Procedures Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(proceduresExtension, 'procedures');
        
        // Create standard block for testing statements if needed
        Blockly.defineBlocksWithJsonArray([
            {
                type: 'test_statement',
                message0: 'test statement',
                previousStatement: null,
                nextStatement: null,
                colour: 160
            },
            {
                type: 'test_value',
                message0: 'test value',
                output: null,
                colour: 160
            }
        ]);
        tester.generator.forBlock['test_statement'] = function() {
            return 'test_stmt();\n';
        };
        tester.generator.forBlock['test_value'] = function() {
            return ['test_val()', 0]; // Order.ATOMIC = 0
        };
    });

    afterEach(async () => {
        await tester.deactivateExtension('procedures');
        tester.dispose();
        delete Blockly.Blocks['test_statement'];
        delete Blockly.Blocks['test_value'];
    });

    it('1. Creation of procedure definition and call blocks', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'myProcedure' });
        expect(defBlock).toBeDefined();
        expect(defBlock.type).toBe(ProcedureNames.PROCEDURE_DEFINITION);
        
        const callBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_CALL, { NAME: 'myProcedure' });
        expect(callBlock).toBeDefined();
        expect(callBlock.type).toBe(ProcedureNames.PROCEDURE_CALL);
    });

    it('2. Code generation of procedure definition (default setup / no statements)', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'testProc' });
        
        // Remove STACK input to simulate no statements
        tester.applyExtraState(defBlock, { id: defBlock.id, hasStatements: false });
        
        const code = tester.generateWorkspaceCode();
        // Since testProc has no statements, it should just be an empty function
        expect(code).toContain('void testProc() {');
        expect(code).toContain('}');
    });

    it('3 & 4. Creation of a block inside and around other blocks and nested generation', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'myProc' });
        
        // Add a statement block inside
        const stmtBlock = tester.createBlock('test_statement');
        tester.connectStatement(defBlock, 'STACK', stmtBlock);
        
        const code = tester.generateWorkspaceCode();
        expect(code).toContain('void myProc() {');
        expect(code).toContain('test_stmt();');
        
        // Check if we call the procedure
        const callBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_CALL, { NAME: 'myProc' });
        
        // test call generation
        const callCode = tester.generateBlockCode(callBlock);
        expect(callCode[0]).toBe('myProc()');
    });

    it('5. Behavior of mutators/extra state (adding parameters)', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'paramProc' });
        
        // Use fullSerialization to add a parameter
        tester.applyExtraState(defBlock, {
            id: defBlock.id,
            fullSerialization: true,
            name: 'paramProc',
            hasStatements: true,
            parameters: [
                { name: 'x', id: 'var-x', paramId: 'param-x' }
            ]
        });

        // Check if mutation XML reflects the parameter
        const xml = tester.getMutationXml(defBlock);
        expect(xml).not.toBeNull();
        if (xml) {
            const args = xml.getElementsByTagName('arg');
            expect(args.length).toBe(1);
            expect(args[0].getAttribute('name')).toBe('x');
        }

        const callBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_CALL, { NAME: 'paramProc' });
        // The call block needs to deserialize state to sync with procedure model
        tester.applyExtraState(callBlock, { name: 'paramProc', params: ['x'] });

        // Ensure ARG0 input exists now that parameter is added
        const argInput = callBlock.getInput('ARG0');
        expect(argInput).toBeDefined();

        // Connect a value to it
        const valBlock = tester.createBlock('test_value');
        tester.connectValueInput(callBlock, 'ARG0', valBlock);

        const callCode = tester.generateBlockCode(callBlock);
        expect(callCode[0]).toBe('paramProc(test_val())');
    });

    it('6. Negative cases and edge cases (disabled blocks)', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'disabledProc' });
        defBlock.setDisabledReason(true, 'disabled');
        
        const code = tester.generateWorkspaceCode();
        // Since it's disabled, it should not generate the procedure code
        expect(code).not.toContain('disabledProc');
        
        const callBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_CALL, { NAME: 'disabledProc' });
        callBlock.setDisabledReason(true, 'disabled');
        
        const callCode = tester.generateWorkspaceCode();
        expect(callCode).not.toContain('disabledProc()');
    });
});
