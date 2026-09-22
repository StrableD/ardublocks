import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import streamExtension from '@/extensions/first-party/stream';
import { StreamNames } from '@/extensions/first-party/stream/names';
import { Order } from '@/features/extensions/generators/builtin/arduino';

describe('Stream Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(streamExtension, 'first-party.stream');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all stream blocks in Blockly', () => {
            expect(tester.isBlockDefined(StreamNames.SET_TIMEOUT)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.AVAILABLE)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.READ)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.PEEK)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.FLUSH)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.PARSE_INT)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.PARSE_FLOAT)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.FIND)).toBe(true);
            expect(tester.isBlockDefined(StreamNames.READ_STRING)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates stream.setTimeout code', () => {
            const block = tester.createBlockWithFields(StreamNames.SET_TIMEOUT, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.setTimeout(1000);\n');
        });

        it('generates stream.available code', () => {
            const block = tester.createBlockWithFields(StreamNames.AVAILABLE, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.available()', Order.UNARY_POSTFIX]);
        });

        it('generates stream.read code', () => {
            const block = tester.createBlockWithFields(StreamNames.READ, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.read()', Order.UNARY_POSTFIX]);
        });

        it('generates stream.peek code', () => {
            const block = tester.createBlockWithFields(StreamNames.PEEK, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.peek()', Order.UNARY_POSTFIX]);
        });

        it('generates stream.flush code', () => {
            const block = tester.createBlockWithFields(StreamNames.FLUSH, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Serial.flush();\n');
        });

        it('generates stream.parseInt code', () => {
            const block = tester.createBlockWithFields(StreamNames.PARSE_INT, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.parseInt()', Order.UNARY_POSTFIX]);
        });

        it('generates stream.parseFloat code', () => {
            const block = tester.createBlockWithFields(StreamNames.PARSE_FLOAT, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.parseFloat()', Order.UNARY_POSTFIX]);
        });

        it('generates stream.find code', () => {
            const block = tester.createBlockWithFields(StreamNames.FIND, { STREAM: 'Serial', TARGET: 'OK' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.find("OK")', Order.UNARY_POSTFIX]);
        });

        it('generates stream.readString code', () => {
            const block = tester.createBlockWithFields(StreamNames.READ_STRING, { STREAM: 'Serial' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Serial.readString()', Order.UNARY_POSTFIX]);
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates full workspace code with Stream operations', () => {
            const setTimeoutBlock = tester.createBlockWithFields(StreamNames.SET_TIMEOUT, { STREAM: 'Serial' });
            const flushBlock = tester.createBlockWithFields(StreamNames.FLUSH, { STREAM: 'Serial' });
            tester.connectNext(setTimeoutBlock, flushBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('Serial.setTimeout(1000);');
            expect(workspaceCode).toContain('Serial.flush();');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });
});
