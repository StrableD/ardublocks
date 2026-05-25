import type * as Blockly from 'blockly/core';
import { CodeGenerator as BlocklyCodeGenerator } from 'blockly/core';

/**
 * Block generator signature used by Blockly for forBlock handlers.
 */
export type BlockGeneratorHandler = (block: Blockly.Block, generator: Blockly.CodeGenerator) => [string, number] | string | null;

/**
 * Registry adapter for one language generator implementation.
 */
export interface LanguageGeneratorAdapter {
    clearBlockHandlers(): void;
    registerBlockHandlers(handlers: Record<string, BlockGeneratorHandler>): void;
}

export abstract class CodeGenerator extends BlocklyCodeGenerator implements LanguageGeneratorAdapter {
    abstract clearBlockHandlers(): void;
    abstract registerBlockHandlers(handlers: Record<string, BlockGeneratorHandler>): void;
}
