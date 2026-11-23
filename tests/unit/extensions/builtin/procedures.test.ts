import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';
import * as Blockly from 'blockly';
import proceduresExtension from '@/extensions/builtin/procedures';
import { ProcedureNames } from '@/extensions/builtin/procedures/names';
import { proceduresToolbox, registerProcedureToolbox } from '@/extensions/builtin/procedures/toolbox';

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
        tester.generator.forBlock.test_statement = () => 'test_stmt();\n';
        tester.generator.forBlock.test_value = () => {
            return ['test_val()', 0]; // Order.ATOMIC = 0
        };
    });

    afterEach(async () => {
        await tester.deactivateExtension('procedures');
        tester.dispose();
        delete Blockly.Blocks.test_statement;
        delete Blockly.Blocks.test_value;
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
            parameters: [{ name: 'x', id: 'var-x', paramId: 'param-x' }]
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

    it('7. Generates procedure with return value and type inference', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'calcVal' });
        defBlock.appendValueInput('RETURN');

        const valBlock = tester.createBlockWithFields('test_value', { VAL: '123' });
        tester.connectValueInput(defBlock, 'RETURN', valBlock);

        const code = tester.generateWorkspaceCode();
        expect(code).toContain('int calcVal() {');
        expect(code).toContain('return test_val();');
    });

    it('8. Handles STATEMENT_PREFIX, STATEMENT_SUFFIX, and INFINITE_LOOP_TRAP', () => {
        tester.generator.STATEMENT_PREFIX = '/* prefix %1 */\n';
        tester.generator.STATEMENT_SUFFIX = '/* suffix %1 */\n';
        tester.generator.INFINITE_LOOP_TRAP = '/* trap %1 */\n';

        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'hookProc' });
        const stmt = tester.createBlock('test_statement');
        tester.connectStatement(defBlock, 'STACK', stmt);

        const code = tester.generateWorkspaceCode();
        expect(code).toContain('/* prefix');
        expect(code).toContain('/* suffix');
        expect(code).toContain('/* trap');

        tester.generator.STATEMENT_PREFIX = '';
        tester.generator.STATEMENT_SUFFIX = '';
        tester.generator.INFINITE_LOOP_TRAP = '';
    });

    it('9. Formats typed parameters with arduinoType and getType models', () => {
        const defBlock = tester.createBlockWithFields(ProcedureNames.PROCEDURE_DEFINITION, { NAME: 'typedProc' });
        defBlock.getVarModels = vi.fn().mockReturnValue([
            { getId: () => 'fVar', getName: () => 'fVar', getType: () => 'float', arduinoType: 'float' },
            { getId: () => 'bVar', getName: () => 'bVar', getType: () => 'bool' },
            { getId: () => 'iVar', getName: () => 'iVar', getType: () => '' }
        ]);

        const code = tester.generateWorkspaceCode();
        expect(code).toContain('void typedProc(float fVar, bool bVar, int iVar) {');
    });

    it('10. Registers and executes procedure toolbox flyout callback', () => {
        const mockCallbacks = new Map<string, (ws: unknown) => unknown[]>();
        const mockWorkspace = {
            getToolboxCategoryCallback: (name: string) => mockCallbacks.get(name),
            registerToolboxCategoryCallback: (name: string, fn: (ws: unknown) => unknown[]) => mockCallbacks.set(name, fn),
            getProcedureMap: () => ({
                getProcedures: () => [
                    {
                        getName: () => 'proc1',
                        getParameters: () => [{ getName: () => 'arg1' }]
                    }
                ]
            })
        } as unknown as Blockly.WorkspaceSvg;

        registerProcedureToolbox(mockWorkspace);

        expect(proceduresToolbox.kind).toBe('category');
        expect(proceduresToolbox.custom).toBe('PROCEDURE_FLYOUT');

        const callback = mockWorkspace.getToolboxCategoryCallback('PROCEDURE_FLYOUT');
        expect(callback).toBeDefined();

        if (callback) {
            const blocks = callback(mockWorkspace) as Array<{ type: string }>;
            expect(blocks).toHaveLength(2);
            expect(blocks[0].type).toBe(ProcedureNames.PROCEDURE_DEFINITION);
            expect(blocks[1].type).toBe(ProcedureNames.PROCEDURE_CALL);
        }
    });
});
