import { Block, CodeGenerator } from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { validateGeneratorKey } from './validation';
import { BlockRegistry } from './blocks';
import { LanguageId } from '../languages';

/**
 * Defines the structure of a generator entry, which includes the programming language, the code generator class, and an array of block generator functions.
 * This structure is used to register generators in the GeneratorRegistry and to associate them with their respective programming languages and block types.
 */
type GeneratorEntry = {
    language: LanguageId;
    codeGenerator: typeof CodeGenerator;
    blockGeneratorFunctions: GeneratorRegistryEntry[];
};

/**
 * Defines the type of a generator function, which takes a Blockly block and a code generator instance as parameters and returns either a string, a tuple of string and number, or null.
 */
type GeneratorFunction = (block: Block, generator: CodeGenerator) => [string, number] | string | null;

/**
 * Defines the structure of a generator registry entry, which includes the block type and the corresponding generator function.
 */
type GeneratorRegistryEntry = {
    blockType: string;
    generatorFunction: GeneratorFunction;
};

/**
 * The GeneratorRegistry class is a singleton that manages the registration and retrieval of code generators for different programming languages and block types.
 * It maintains a map of generators by programming language and provides methods to register new generators, retrieve generators by language and block type, check for the existence of generators, list all generators for a given language, and clear the registry.
 * This class is used internally by the extension system to manage the code generators defined in the extension manifests and to provide access to them when needed.
 * It also ensures that there are no duplicate generator languages registered and that generator functions are properly validated against the registered blocks for the corresponding programming language.
 */
export class GeneratorRegistry {
    private generators: Map<GeneratorEntry['language'], Omit<GeneratorEntry, 'language'>> = new Map();
    private static instance: GeneratorRegistry;

    private constructor() {}

    /**
     * Gets the singleton instance of the GeneratorRegistry. If the instance does not exist, it creates a new one.
     * @returns The singleton instance of the GeneratorRegistry
     */
    static getInstance(): GeneratorRegistry {
        if (!GeneratorRegistry.instance) {
            GeneratorRegistry.instance = new GeneratorRegistry();
        }
        return GeneratorRegistry.instance;
    }

    /**
     * Registers a {@link GeneratorEntry} in the registry.
     * After the registration is completed the generator can be accessed by the programming language and the block type.
     * @param entry The {@link GeneratorEntry} to be registered
     * @throws {@link ExtensionError} 
     * If a generator with the same language already exists or if the generator functions are invalid for the registered blocks of the corresponding programming language
     */
    register(entry: GeneratorEntry): void {
        if (this.generators.has(entry.language)) {
            throw new ExtensionError(ExtensionErrorCode.DuplicateGeneratorLanguage);
        }
        validateGeneratorKey(
            entry.blockGeneratorFunctions.reduce((acc, curr) => ((acc[curr.blockType] = curr.generatorFunction), acc), {} as CodeGenerator['forBlock']),
            BlockRegistry.getInstance()
                .listByLanguage(entry.language)
                .map(block => block.type)
        );
        this.generators.set(entry.language, { blockGeneratorFunctions: entry.blockGeneratorFunctions, codeGenerator: entry.codeGenerator });
    }

    /**
     * Retrieves the code generator class for a given programming language.
     * It returns the code generator class that matches the given programming language, or undefined if no generator for the given programming language is found.
     * @param language The programming language to retrieve the code generator for
     * @returns The code generator class that matches the given programming language, or undefined if no generator for the given programming language is found
     */
    getCodeGeneratorByLanguage(language: LanguageId): typeof CodeGenerator | undefined {
        const entry = this.generators.get(language);
        return entry?.codeGenerator || undefined;
    }

    /**
     * Retrieves a generator function by programming language and block type.
     * It returns the generator function that matches the given programming language and block type, or undefined if no generator for the given programming language and block type is found.
     * @param language The programming language to retrieve the generator function for
     * @param blockType The block type to retrieve the generator function for
     * @returns The generator function that matches the given programming language and block type, or undefined if no generator for the given programming language and block type is found
     */
    getGeneratorFunction(language: string, blockType: string): GeneratorFunction | undefined {
        const generatorEntries = this.generators.get(language);
        if (generatorEntries) {
            const generatorEntry = generatorEntries.blockGeneratorFunctions.find(entry => entry.blockType === blockType);
            if (generatorEntry) {
                return generatorEntry.generatorFunction;
            }
        }
        return undefined;
    }

    /**
     * Checks if a generator for the given programming language exists in the registry.
     * It returns true if a generator for the given programming language is found, otherwise it returns false.
     * @param language The programming language to check for
     * @returns True if a generator for the given programming language is found, otherwise false
     */
    hasLanguage(language: string): boolean {
        return this.generators.has(language);
    }

    /**
     * Checks if a generator for the given programming language and block type exists in the registry.
     * It checks all registered generators for the given programming language and returns true if a generator for the given block type is found, otherwise it returns false.
     * @param language The programming language to check for
     * @param blockType The block type to check for
     * @returns True if a generator for the given programming language and block type is found, otherwise false
     */
    hasBlockTypeForLanguage(language: string, blockType: string): boolean {
        const generatorEntries = this.generators.get(language);
        if (generatorEntries) {
            return generatorEntries.blockGeneratorFunctions.some(entry => entry.blockType === blockType);
        }
        return false;
    }

    /**
     * Lists all generator functions for a given programming language.
     * It returns an array of generator registry entries that match the given programming language. If no generators are found for the given programming language, it returns an empty array.
     * @param language The programming language to list generator functions for
     * @returns An array of generator registry entries that match the given programming language, or an empty array if no generators are found for the given programming language
     */
    listByLanguage(language: LanguageId): GeneratorRegistryEntry[] {
        const entry = this.generators.get(language);
        return entry?.blockGeneratorFunctions || [];
    }

    /**
     * Clears all registered generators from the registry.
     * This method is useful for testing purposes or when the registry needs to be reset to an empty state.
     */
    clear(): void {
        this.generators.clear();
    }
}
