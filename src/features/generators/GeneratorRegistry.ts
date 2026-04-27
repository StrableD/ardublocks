import type { BlockGeneratorHandler, LanguageGeneratorAdapter } from './types';

/**
 * Central registry for language base generators.
 * The app owns base generators and extensions only contribute forBlock handlers.
 */
export class GeneratorRegistry {
    private static instance: GeneratorRegistry | null = null;
    private adapters: Map<string, LanguageGeneratorAdapter> = new Map();

    private constructor() {}

    /** Returns the singleton registry. */
    static getInstance(): GeneratorRegistry {
        if (!GeneratorRegistry.instance) {
            GeneratorRegistry.instance = new GeneratorRegistry();
        }
        return GeneratorRegistry.instance;
    }

    /** Registers a language generator adapter. */
    registerLanguage(language: string, adapter: LanguageGeneratorAdapter): void {
        this.adapters.set(language, adapter);
    }

    /** Returns true when a language base generator exists. */
    hasLanguage(language: string): boolean {
        return this.adapters.has(language);
    }

    /** Replaces all handlers for a language with provided handlers. */
    replaceHandlers(language: string, handlers: Record<string, BlockGeneratorHandler>): void {
        const adapter = this.adapters.get(language);
        if (!adapter) {
            throw new Error(`No base generator registered for language: ${language}`);
        }
        adapter.clearBlockHandlers();
        adapter.registerBlockHandlers(handlers);
    }

    /** Clears all known language adapters. */
    clear(): void {
        this.adapters.clear();
    }
}
