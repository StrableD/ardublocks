import { createExtensionTester, ExtensionTester } from '@tests/shared/extension-tester';
import eventsExtension from '@/extensions/builtin/events';
import { EventNames } from '@/extensions/builtin/events/names';
import * as Blockly from 'blockly';

describe('Events Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(eventsExtension, 'events');
        
        Blockly.defineBlocksWithJsonArray([
            {
                type: 'test_statement',
                message0: 'test statement',
                previousStatement: null,
                nextStatement: null,
                colour: 160
            }
        ]);
        tester.generator.forBlock['test_statement'] = function() {
            return 'test_stmt();\n';
        };
    });

    afterEach(async () => {
        await tester.deactivateExtension('events');
        tester.dispose();
        delete Blockly.Blocks['test_statement'];
    });

    it('should create setup block', () => {
        const block = tester.createBlock(EventNames.SETUP);
        expect(block).toBeDefined();
        expect(block.type).toBe(EventNames.SETUP);
    });

    it('should generate setup code', () => {
        const block = tester.createBlock(EventNames.SETUP);
        const stmt = tester.createBlock('test_statement');
        tester.connectStatement(block, 'DO_SETUP', stmt);
        
        const code = tester.generateWorkspaceCode();
        expect(code).toContain('void setup() {');
        expect(code).toContain('test_stmt();');
    });

    it('should create loop block', () => {
        const block = tester.createBlock(EventNames.LOOP);
        expect(block).toBeDefined();
        expect(block.type).toBe(EventNames.LOOP);
    });

    it('should generate loop code', () => {
        const block = tester.createBlock(EventNames.LOOP);
        const stmt = tester.createBlock('test_statement');
        tester.connectStatement(block, 'LOOP_BODY', stmt);
        
        const code = tester.generateWorkspaceCode();
        expect(code).toContain('void loop() {');
        expect(code).toContain('test_stmt();');
    });

    it('should handle negative and edge cases', () => {
        const block = tester.createBlock(EventNames.SETUP);
        block.setDisabledReason(true, 'disabled');
        tester.generateWorkspaceCode();
        // No setup function should be added for disabled block
        expect(tester.generator._customFunctions['setup']).toBeUndefined();
    });
});
