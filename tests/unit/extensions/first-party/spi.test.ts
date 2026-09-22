import { ExtensionTester, createExtensionTester } from '@tests/shared/extension-tester';
import spiExtension from '@/extensions/first-party/spi';
import { SPINames } from '@/extensions/first-party/spi/names';
import { Order } from '@/features/extensions/generators/builtin/arduino';

describe('SPI Extension', () => {
    let tester: ExtensionTester;

    beforeEach(async () => {
        tester = createExtensionTester();
        await tester.activateExtension(spiExtension, 'first-party.spi');
    });

    afterEach(() => {
        tester.dispose();
    });

    describe('Block Configurations', () => {
        it('registers all SPI blocks in Blockly', () => {
            expect(tester.isBlockDefined(SPINames.BEGIN)).toBe(true);
            expect(tester.isBlockDefined(SPINames.END)).toBe(true);
            expect(tester.isBlockDefined(SPINames.TRANSFER)).toBe(true);
            expect(tester.isBlockDefined(SPINames.SET_BIT_ORDER)).toBe(true);
            expect(tester.isBlockDefined(SPINames.SET_CLOCK_DIVIDER)).toBe(true);
            expect(tester.isBlockDefined(SPINames.SET_DATA_MODE)).toBe(true);
            expect(tester.isBlockDefined(SPINames.USING_INTERRUPT)).toBe(true);
        });
    });

    describe('Code Generators', () => {
        it('generates SPI.begin code and includes SPI.h', () => {
            const block = tester.createBlock(SPINames.BEGIN);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.begin();\n');

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <SPI.h>');
            expect(workspaceCode).toContain('SPI.begin();');
        });

        it('generates SPI.end code', () => {
            const block = tester.createBlock(SPINames.END);
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.end();\n');
        });

        it('generates SPI.transfer code', () => {
            const block = tester.createBlock(SPINames.TRANSFER);
            const code = tester.generateBlockCode(block);
            expect(code).toEqual(['SPI.transfer(0)', Order.UNARY_POSTFIX]);
        });

        it('generates SPI.setBitOrder code', () => {
            const block = tester.createBlockWithFields(SPINames.SET_BIT_ORDER, { ORDER: 'MSBFIRST' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.setBitOrder(MSBFIRST);\n');
        });

        it('generates SPI.setClockDivider code', () => {
            const block = tester.createBlockWithFields(SPINames.SET_CLOCK_DIVIDER, { DIVIDER: 'SPI_CLOCK_DIV4' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.setClockDivider(SPI_CLOCK_DIV4);\n');
        });

        it('generates SPI.setDataMode code', () => {
            const block = tester.createBlockWithFields(SPINames.SET_DATA_MODE, { MODE: 'SPI_MODE0' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.setDataMode(SPI_MODE0);\n');
        });

        it('generates SPI.usingInterrupt code', () => {
            const block = tester.createBlockWithFields(SPINames.USING_INTERRUPT, { INTERRUPT: '0' });
            const code = tester.generateBlockCode(block);
            expect(code).toBe('SPI.usingInterrupt(0);\n');
        });
    });

    describe('Workflow & Workspace Code Generation', () => {
        it('generates full sketch with SPI setup and transfer', () => {
            const beginBlock = tester.createBlock(SPINames.BEGIN);
            const modeBlock = tester.createBlockWithFields(SPINames.SET_DATA_MODE, { MODE: 'SPI_MODE0' });
            tester.connectNext(beginBlock, modeBlock);

            const workspaceCode = tester.generateWorkspaceCode();
            expect(workspaceCode).toContain('#include <SPI.h>');
            expect(workspaceCode).toContain('SPI.begin();');
            expect(workspaceCode).toContain('SPI.setDataMode(SPI_MODE0);');
            expect(workspaceCode).toContain('void setup()');
            expect(workspaceCode).toContain('void loop()');
        });
    });
});
