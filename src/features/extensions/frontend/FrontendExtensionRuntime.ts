import 'blockly';
import * as Blockly from 'blockly/core';
import type { BlockDefinition, FrontendExtension } from './types';
import type { ExtensionManifest } from '@/features/extensions/manifest';
import type { BlockGeneratorHandler } from '@/features/generators';
import { GeneratorRegistry } from '@/features/generators';

/**
 * Frontend runtime that activates built-in extensions and maps contributions
 * to Blockly block definitions, toolbox categories and language generators.
 */
export class FrontendExtensionRuntime {
    private static instance: FrontendExtensionRuntime | null = null;
    private extensions: FrontendExtension[] = [];

    private constructor() {}

    /** Returns singleton runtime instance. */
    static getInstance(): FrontendExtensionRuntime {
        if (!FrontendExtensionRuntime.instance) {
            FrontendExtensionRuntime.instance = new FrontendExtensionRuntime();
        }
        return FrontendExtensionRuntime.instance;
    }

    /** Aggregates block definitions for the active language. */
    getBlockDefinitions(language: string): Record<string, BlockDefinition> {
        const aggregate: Record<string, BlockDefinition> = {};
        for (const extension of this.extensions) {
            if (!this.supportsLanguage(extension, language)) {
                continue;
            }
            for (const [blockType, blockDefinition] of Object.entries(extension.contribution.blockDefinitions ?? {})) {
                if (Blockly.Blocks[blockType]) {
                    continue;
                }
                aggregate[blockType] = blockDefinition;
            }
        }
        return aggregate;
    }

    /** Aggregates toolbox category additions for the active language. */
    getToolboxCategories(language: string): Blockly.utils.toolbox.ToolboxItemInfo[] {
        const additions: Blockly.utils.toolbox.ToolboxItemInfo[] = [];
        for (const extension of this.extensions) {
            if (!this.supportsLanguage(extension, language)) {
                continue;
            }
            additions.push(...(extension.contribution.toolboxCategories ?? []));
        }
        return additions;
    }

    /** Applies generator handlers for a language into the base generator adapter. */
    applyLanguageGenerators(language: string): void {
        const handlers: Record<string, BlockGeneratorHandler> = {};
        for (const extension of this.extensions) {
            if (!this.supportsLanguage(extension, language)) {
                continue;
            }
            Object.assign(handlers, extension.contribution.generatorHandlers?.[language] ?? {});
        }

        const registry = GeneratorRegistry.getInstance();
        if (registry.hasLanguage(language)) {
            registry.replaceHandlers(language, handlers);
        }
    }

    registerExtension(extension: FrontendExtension): void {
        if (this.extensions.some(existing => existing.manifest.id === extension.manifest.id)) {
            return;
        }

        this.extensions.push(extension);
    }

    /** Unregisters an extension by its manifest id. */
    unregisterExtensionById(id: string): void {
        const idx = this.extensions.findIndex(e => e.manifest.id === id);
        if (idx >= 0) {
            this.extensions.splice(idx, 1);
        }
    }

    /** Lists registered extension manifests. */
    listRegisteredExtensions(): ExtensionManifest[] {
        return this.extensions.map(e => e.manifest);
    }

    private supportsLanguage(extension: FrontendExtension, language: string): boolean {
        return extension.manifest.programmingLanguages.some(entry => entry.name === language);
    }
}
