import * as Blockly from 'blockly';
import { ExtensionError, ExtensionErrorCode } from '../errors';
import type { CodeGenerator } from '../generators';
import type { BlockContribution, Extension, ExtensionContext } from '../sdk';
import type { FrontendExtension, FrontendExtensionMetadata } from './types';

export class ExtensionRegister {
    private extensionMetadata: Map<string, FrontendExtensionMetadata> = new Map();
    private extensionContribution: Map<string, Extension> = new Map();
    private activeExtensions: string[] = [];
    private toolboxContent: Blockly.utils.toolbox.ToolboxItemInfo[] = [];
    private currentLocale: string = 'en';

    constructor(private generators: Record<string, CodeGenerator>) {}

    registerExtensionMetadata(extensionMetadata: FrontendExtensionMetadata) {
        if (this.extensionMetadata.has(extensionMetadata.manifest.id)) {
            return;
        }
        this.extensionMetadata.set(extensionMetadata.manifest.id, extensionMetadata);
    }

    registerExtension(extension: FrontendExtension) {
        const id = extension.manifest.id;
        this.registerExtensionMetadata({
            manifest: extension.manifest,
            origin: extension.origin
        });

        if (!this.extensionContribution.has(id)) {
            this.extensionContribution.set(id, {
                activate: extension.activate,
                deactivate: extension.deactivate,
                contributes: extension.contributes
            });
        }
    }

    unregisterExtension(id: string) {
        if (this.extensionContribution.has(id)) {
            this.extensionContribution.delete(id);
        }
        if (this.extensionMetadata.has(id)) {
            this.extensionMetadata.delete(id);
        }
    }

    getExtensionMetadata(id: string) {
        return this.extensionMetadata.get(id);
    }

    getExtension(id: string) {
        const contributes = this.extensionContribution.get(id);
        const metadata = this.extensionMetadata.get(id);
        if (!contributes || !metadata) {
            return undefined;
        }
        return {
            ...metadata,
            ...contributes
        } as FrontendExtension;
    }

    isExtensionLoaded(id: string): boolean {
        return this.extensionContribution.has(id);
    }

    listExtensionMetadata() {
        return Array.from(this.extensionMetadata.values());
    }

    isExtensionActive(id: string): boolean {
        return this.activeExtensions.includes(id);
    }

    listActiveExtensions(): string[] {
        return [...this.activeExtensions];
    }

    getLocale(): string {
        return this.currentLocale;
    }

    /**
     * Updates the active locale for all currently registered active extensions
     * and injects their message tables into the targeted Blockly instances.
     *
     * @param locale - Target locale tag (e.g. 'en', 'de').
     * @param blocklyInstance - Optional target Blockly instance.
     */
    setLocale(locale: string, blocklyInstance?: typeof Blockly) {
        this.currentLocale = locale;
        const instances = new Set(this.getBlocklyInstances(blocklyInstance));

        for (const id of this.activeExtensions) {
            const ext = this.getExtension(id);
            if (ext) {
                for (const b of instances) {
                    this.applyExtensionMessages(ext, locale, b);
                }
            }
        }
    }

    /**
     * Injects an extension's messages into Blockly.Msg using layered fallback
     * (English baseline followed by the requested locale) with prototype protection.
     *
     * @param ext - The extension providing contributes.messages.
     * @param locale - Target locale tag.
     * @param b - Target Blockly instance containing Msg.
     */
    private applyExtensionMessages(ext: Extension, locale: string, b: typeof Blockly) {
        if (!ext.contributes?.messages || !b?.Msg) {
            return;
        }

        // Apply English baseline first if present
        if (ext.contributes.messages.en) {
            this.safeAssignMessages(b.Msg, ext.contributes.messages.en);
        }

        // Layer requested locale messages on top
        if (locale !== 'en' && ext.contributes.messages[locale]) {
            this.safeAssignMessages(b.Msg, ext.contributes.messages[locale]);
        } else if (!ext.contributes.messages.en) {
            const fallback = ext.contributes.messages[locale] || Object.values(ext.contributes.messages)[0];
            if (fallback) {
                this.safeAssignMessages(b.Msg, fallback);
            }
        }
    }

    /**
     * Safely copies key-value string messages to the target dictionary,
     * ignoring dangerous prototype pollution keys.
     */
    private safeAssignMessages(target: Record<string, string>, source: Record<string, string>) {
        for (const [key, val] of Object.entries(source)) {
            if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
                continue;
            }
            if (typeof val === 'string') {
                target[key] = val;
            }
        }
    }

    async activateExtension(id: string, ctx: ExtensionContext) {
        const extension = this.getExtension(id);
        if (extension === undefined) {
            throw Error(`Extension with id '${id}' not found.`);
        }
        if (this.activeExtensions.includes(id)) {
            return true;
        }
        try {
            await extension.activate?.(ctx);

            this.applyExtensionMessages(extension, this.currentLocale, ctx.Blockly || Blockly);
            this.registerBlocks(extension.contributes.blocks, ctx);
            this.toolboxContent.push(extension.contributes.toolbox);
            this.updateToolbox(ctx.workspace);

            this.activeExtensions.push(id);
            return true;
        } catch (error) {
            throw Error('Extension activation failed', { cause: error });
        }
    }

    async deactivateExtension(id: string, ctx: ExtensionContext) {
        const extension = this.getExtension(id);
        if (extension === undefined) {
            throw Error(`Extension with id '${id}' not found.`);
        }
        if (!this.activeExtensions.includes(id)) {
            return true;
        }
        try {
            await extension.deactivate?.(ctx);

            this.toolboxContent = this.toolboxContent.filter(content => content !== extension.contributes.toolbox);
            this.updateToolbox(ctx.workspace);

            this.activeExtensions = this.activeExtensions.filter(entry => entry !== id);
            return true;
        } catch (error) {
            throw Error('Extension deactivation failed', { cause: error });
        }
    }

    hasLibraries(id: string, language: string) {
        const extension = this.getExtension(id);
        if (extension === undefined) {
            throw Error(`Extension with id '${id}' not found.`);
        }
        return extension.manifest.libraries?.[language] !== undefined;
    }

    getLibraries(id: string, language: string) {
        const extension = this.getExtension(id);
        if (extension === undefined) {
            throw Error(`Extension with id '${id}' not found.`);
        }
        return extension.manifest.libraries?.[language];
    }

    updateLanguage(language: string) {
        const generator = this.generators[language];
        if (generator === undefined) {
            throw new Error(`No generator found for language ${language}`);
        }

        const handlers = this.activeExtensions
            .map(id => this.getExtension(id))
            .filter(ext => ext !== undefined)
            .map(ext => ext.contributes?.generator?.[language])
            .filter((gen): gen is NonNullable<typeof gen> => gen !== undefined);
        const handlerKeys = handlers.flatMap(gen => Object.keys(gen));
        if (new Set(handlerKeys).size !== handlerKeys.length) {
            throw new ExtensionError(ExtensionErrorCode.EXT_DUPLICATE_GENERATOR_KEY, 'There are some keys defined more than once to handle a block type');
        }

        generator.registerBlockHandlers(handlers.reduce((prevGen, currGen) => Object.assign(prevGen, currGen), {}));
    }

    generateCode(language: string, workspace: Blockly.WorkspaceSvg) {
        if (this.generators[language] === undefined) {
            throw new Error(`No generator found for language ${language}`);
        }
        return this.generators[language].workspaceToCode(workspace);
    }

    /**
     * Collects all active Blockly instances across module, context, and global environments.
     */
    private getBlocklyInstances(custom?: typeof Blockly): (typeof Blockly)[] {
        return [Blockly, custom, typeof globalThis !== 'undefined' ? (globalThis as { Blockly?: typeof Blockly }).Blockly : undefined].filter((b): b is typeof Blockly =>
            Boolean(b)
        );
    }

    /**
     * Applies frontend extension contributions to Blockly.
     */
    private registerBlocks(blocks: BlockContribution, ctx: ExtensionContext): void {
        const resolvedBlocks = typeof blocks === 'function' ? blocks(ctx) : blocks;
        const instances = this.getBlocklyInstances(ctx.Blockly);

        for (const b of instances) {
            const blockMap = Array.isArray(resolvedBlocks)
                ? b.common?.createBlockDefinitionsFromJsonArray?.(resolvedBlocks) || Blockly.common.createBlockDefinitionsFromJsonArray(resolvedBlocks)
                : resolvedBlocks;
            if (b.common?.defineBlocks) {
                b.common.defineBlocks(blockMap);
            }
            if (b.Blocks) {
                Object.assign(b.Blocks, blockMap);
            }
        }
    }

    /**
     * Updates a workspace toolbox with extension additions.
     */
    public refreshToolbox(workspace?: Blockly.WorkspaceSvg): void {
        this.updateToolbox(workspace);
    }

    private updateToolbox(workspace?: Blockly.WorkspaceSvg): void {
        if (!workspace) {
            return;
        }
        workspace.updateToolbox({
            kind: 'categoryToolbox',
            contents: this.toolboxContent
        });
    }
}
