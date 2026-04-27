import type * as Blockly from 'blockly/core';

/**
 * Block generator signature used by Blockly for forBlock handlers.
 */
export type BlockGeneratorHandler = (
    block: Blockly.Block,
    generator: Blockly.CodeGenerator
) => [string, number] | string | null;

/**
 * Registry adapter for one language generator implementation.
 */
export interface LanguageGeneratorAdapter {
    clearBlockHandlers(): void;
    registerBlockHandlers(handlers: Record<string, BlockGeneratorHandler>): void;
}
