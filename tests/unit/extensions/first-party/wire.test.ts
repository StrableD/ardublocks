import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import wireExtension from '@/extensions/first-party/wire';
import { WireNames } from '@/extensions/first-party/wire/names';
import { Order } from '@/features/extensions/generators/builtin/arduino';

describe('Wire Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(wireExtension, 'first-party.wire');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all Wire blocks in Blockly', () => {
            expect(tester.isBlockDefined(WireNames.BEGIN)).toBe(true);
            expect(tester.isBlockDefined(WireNames.REQUEST_FROM)).toBe(true);
            expect(tester.isBlockDefined(WireNames.BEGIN_TRANSMISSION)).toBe(true);
            expect(tester.isBlockDefined(WireNames.END_TRANSMISSION)).toBe(true);
            expect(tester.isBlockDefined(WireNames.WRITE)).toBe(true);
            expect(tester.isBlockDefined(WireNames.AVAILABLE)).toBe(true);
            expect(tester.isBlockDefined(WireNames.READ)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates Wire.begin code and includes Wire.h', () => {
            const block = tester.createBlock(WireNames.BEGIN);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Wire.begin();\n');

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Wire.h>');
            expect(workspaceCode).toContain('Wire.begin();');
        });

        it('generates Wire.begin code with slave address', () => {
            const block = tester.createBlockWithFields(WireNames.BEGIN, { ADDRESS: '0x08' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Wire.begin(0x08);\n');
        });

        it('generates Wire.requestFrom code', () => {
            const block = tester.createBlockWithFields(WireNames.REQUEST_FROM, { ADDRESS: '0x08', QUANTITY: '6' });
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Wire.requestFrom(0x08, 6)', Order.UNARY_POSTFIX]);
        });

        it('generates Wire.beginTransmission code', () => {
            const block = tester.createBlockWithFields(WireNames.BEGIN_TRANSMISSION, { ADDRESS: '0x08' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Wire.beginTransmission(0x08);\n');
        });

        it('generates Wire.endTransmission code', () => {
            const block = tester.createBlockWithFields(WireNames.END_TRANSMISSION, { STOP: 'TRUE' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Wire.endTransmission();\n');

            const blockNoStop = tester.createBlockWithFields(WireNames.END_TRANSMISSION, { STOP: 'FALSE' });
            const codeNoStop = tester.generateBlockCode(blockNoStop);
            expect(codeNoStop).toBe('Wire.endTransmission(false);\n');
        });

        it('generates Wire.write code', () => {
            const block = tester.createBlockWithFields(WireNames.WRITE, { VALUE: '0x00' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('Wire.write("0x00");\n');
        });

        it('generates Wire.available code', () => {
            const block = tester.createBlock(WireNames.AVAILABLE);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Wire.available()', Order.UNARY_POSTFIX]);
        });

        it('generates Wire.read code', () => {
            const block = tester.createBlock(WireNames.READ);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['Wire.read()', Order.UNARY_POSTFIX]);
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates complete I2C sketch', () => {
            const beginBlock = tester.createBlock(WireNames.BEGIN);
            const txBlock = tester.createBlockWithFields(WireNames.BEGIN_TRANSMISSION, { ADDRESS: '0x08' });
            const writeBlock = tester.createBlockWithFields(WireNames.WRITE, { VALUE: '0x01' });
            const endTxBlock = tester.createBlockWithFields(WireNames.END_TRANSMISSION, { STOP: 'TRUE' });

            tester.connectNext(beginBlock, txBlock);
            tester.connectNext(txBlock, writeBlock);
            tester.connectNext(writeBlock, endTxBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <Wire.h>');
            expect(workspaceCode).toContain('Wire.begin();');
            expect(workspaceCode).toContain('Wire.beginTransmission(0x08);');
            expect(workspaceCode).toContain('Wire.write("0x01");');
            expect(workspaceCode).toContain('Wire.endTransmission();');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });
});
