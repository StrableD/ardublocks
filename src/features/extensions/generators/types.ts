import type * as Blockly from 'blockly/core';
import { CodeGenerator as BlocklyCodeGenerator } from 'blockly/core';

/**
 * Block generator signature used by Blockly for forBlock handlers.
 */
export type BlockGeneratorHandler = (block: Blockly.Block, generator: CodeGenerator) => BlockWithReturn | string | null;
export type BlockWithReturn = [string, number];
export type ForBlock = Record<string, BlockGeneratorHandler>;

/**
 * Registry adapter for one language generator implementation.
 */
export interface LanguageGeneratorAdapter {
    clearBlockHandlers(): void;
    registerBlockHandlers(handlers: ForBlock): void;
}

export abstract class CodeGenerator extends BlocklyCodeGenerator implements LanguageGeneratorAdapter {
    abstract _includes: { [name: string]: string };
    abstract _definitions: { [name: string]: string };
    abstract _customFunctions: { [name: string]: string };
    abstract clearBlockHandlers(): void;
    abstract registerBlockHandlers(handlers: ForBlock): void;
    abstract quote(string: string): string;
}
