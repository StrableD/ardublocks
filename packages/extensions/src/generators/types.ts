import type * as Blockly from 'blockly';
import { CodeGenerator as BlocklyCodeGenerator } from 'blockly';

/**
 * Generator function signature invoked by Blockly to generate target code for a single block instance.
 *
 * @param block - The Blockly block instance to generate code from.
 * @param generator - The active {@link CodeGenerator} instance.
 * @returns A tuple of `[codeString, orderOfOperation]` for value blocks, a statement `string` for statement blocks, or `null`.
 */
export type BlockGeneratorHandler = (block: Blockly.Block, generator: CodeGenerator) => BlockWithReturn | string | null;

/**
 * Return type for expression / value block generators consisting of `[codeString, operatorPrecedence]`.
 */
export type BlockWithReturn = [string, number];

/**
 * Mapping of block type names to their respective code generation handler functions.
 */
export type ForBlock = Record<string, BlockGeneratorHandler>;

/**
 * Adapter interface allowing dynamic registration and clearing of block code generator handlers.
 */
export interface LanguageGeneratorAdapter {
    /** Clears all custom block generator handlers previously registered on this generator. */
    clearBlockHandlers(): void;
    /** Registers a dictionary of block generator handlers on this language generator. */
    registerBlockHandlers(handlers: ForBlock): void;
}

/**
 * Abstract base class extending Blockly's `CodeGenerator` with Arduino-specific code sections
 * (includes, definitions, custom functions) and handler registration capabilities.
 */
export abstract class CodeGenerator extends BlocklyCodeGenerator implements LanguageGeneratorAdapter {
    /** Dictionary of `#include` preprocessor directives keyed by header name. */
    abstract _includes: { [name: string]: string };
    /** Dictionary of global definitions (constants, variables, struct declarations) keyed by identifier. */
    abstract _definitions: { [name: string]: string };
    /** Dictionary of custom C/C++ helper function implementations keyed by function name. */
    abstract _customFunctions: { [name: string]: string };

    /** Clears custom block handlers registered with this generator. */
    abstract clearBlockHandlers(): void;
    /** Registers custom block generator handlers. */
    abstract registerBlockHandlers(handlers: ForBlock): void;
    /** Escapes and quotes a string literal for target code output. */
    abstract quote(string: string): string;
}

