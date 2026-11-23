import { createExtensionTester, type ExtensionTester } from '@tests/shared/extension-tester';
import eventsExtension from '@/extensions/builtin/events';
import { EventNames } from '@/extensions/builtin/events/names';
import printExtension from '@/extensions/first-party/print';
import { PrintNames } from '@/extensions/first-party/print/names';

describe('Print Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(printExtension, 'first-party.print');
        await tester.activateExtension(eventsExtension, 'builtin.events');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all print blocks in Blockly', () => {
            expect(tester.isBlockDefined(PrintNames.PRINT)).toBe(true);
            expect(tester.isBlockDefined(PrintNames.PRINTLN)).toBe(true);
            expect(tester.isBlockDefined(PrintNames.WRITE)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates print.print code without format', () => {
            const block = tester.createBlockWithFields(PrintNames.PRINT, { TARGET: 'Serial', FORMAT: 'NONE' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.print("");\n');
        });

        it('generates print.print code with format', () => {
            const block = tester.createBlockWithFields(PrintNames.PRINT, { TARGET: 'Serial', FORMAT: 'HEX' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.print("", HEX);\n');
        });

        it('generates print.println code without args', () => {
            const block = tester.createBlockWithFields(PrintNames.PRINTLN, { TARGET: 'Serial', FORMAT: 'NONE' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.println();\n');
        });

        it('generates print.write code', () => {
            const block = tester.createBlockWithFields(PrintNames.WRITE, { TARGET: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.write(0);\n');
        });
    });

    describe('Workflow & Workspace Code Generation and Compilation', () => {
        it('generates full sketch and compiles with arduino-cli', async () => {
            const setupBlock = tester.createBlock(EventNames.SETUP);
            const printBlock = tester.createBlockWithFields(PrintNames.PRINT, { TARGET: 'Serial', FORMAT: 'NONE' });
            const printlnBlock = tester.createBlockWithFields(PrintNames.PRINTLN, { TARGET: 'Serial', FORMAT: 'NONE' });

            tester.connectStatement(setupBlock, 'DO_SETUP', printBlock);
            tester.connectNext(printBlock, printlnBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('Serial.print("");');
            expect(workspaceCode).toContain('Serial.println();');
            expect(workspaceCode).toContain('void setup()');

            await expect(tester.compileCode(workspaceCode)).resolves.toBeDefined();
        });
    });
});
