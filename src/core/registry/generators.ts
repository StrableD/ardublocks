import { Block, CodeGenerator } from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { validateGeneratorKey } from './validation';
import { BlockRegistry } from './blocks';
import { LanguageId } from '../languages';

type GeneratorEntry = {
    language: LanguageId;
    codeGenerator: typeof CodeGenerator;
    blockGeneratorFunctions: GeneratorRegistryEntry[];
};

type GeneratorFunction = (block: Block, generator: CodeGenerator) => [string, number] | string | null;

type GeneratorRegistryEntry = {
    blockType: string;
    generatorFunction: GeneratorFunction;
};

export class GeneratorRegistry {
    private generators: Map<GeneratorEntry['language'], Omit<GeneratorEntry, 'language'>> = new Map();
    private static instance: GeneratorRegistry;

    private constructor() {}

    static getInstance(): GeneratorRegistry {
        if (!GeneratorRegistry.instance) {
            GeneratorRegistry.instance = new GeneratorRegistry();
        }
        return GeneratorRegistry.instance;
    }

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

    getCodeGeneratorByLanguage(language: LanguageId): typeof CodeGenerator | undefined {
        const entry = this.generators.get(language);
        return entry?.codeGenerator || undefined;
    }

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

    hasLanguage(language: string): boolean {
        return this.generators.has(language);
    }

    hasBlockTypeForLanguage(language: string, blockType: string): boolean {
        const generatorEntries = this.generators.get(language);
        if (generatorEntries) {
            return generatorEntries.blockGeneratorFunctions.some(entry => entry.blockType === blockType);
        }
        return false;
    }

    listByLanguage(language: LanguageId): GeneratorRegistryEntry[] {
        const entry = this.generators.get(language);
        return entry?.blockGeneratorFunctions || [];
    }

    clear(): void {
        this.generators.clear();
    }
}
