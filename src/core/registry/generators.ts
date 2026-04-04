import { CodeGenerator } from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../extensions/errors';
import { Registry } from '.';
import { validateGeneratorKey } from './validation';
import { BlockRegistry } from './blocks';

type GeneratorEntry = {
    language: string;
    generator: CodeGenerator;
};

export class GeneratorRegistry implements Registry<GeneratorEntry> {
    private generators: Map<string, CodeGenerator> = new Map();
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
            entry.generator,
            BlockRegistry.getInstance()
                .getByLanguage(entry.language)
                .map(block => block.type)
        );
        this.generators.set(entry.language, entry.generator);
    }

    get(language: string): GeneratorEntry | undefined {
        const generator = this.generators.get(language);
        if (generator) {
            return { language: language, generator: generator };
        }
        return undefined;
    }

    getGenerator(language: string): CodeGenerator | undefined {
        return this.generators.get(language);
    }

    has(language: string): boolean {
        return this.generators.has(language);
    }

    list(): { language: string; generator: CodeGenerator }[] {
        return Array.from(this.generators.entries()).map(([language, generator]) => ({ language, generator }));
    }

    clear(): void {
        this.generators.clear();
    }
}
