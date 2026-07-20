import * as Blockly from 'blockly';
import type { FrontendExtension, FrontendExtensionMetadata } from './types';
import { BlockContribution, Extension, ExtensionContext } from '../sdk';
import { CodeGenerator } from '../generators/';
import { ExtensionError, ExtensionErrorCode } from '../errors';

export class ExtensionRegister {
    private extensionMetadata: Map<string, FrontendExtensionMetadata> = new Map();
    private extensionContribution: Map<string, Extension> = new Map();
    private activeExtensions: string[] = [];
    private toolboxContent: Blockly.utils.toolbox.ToolboxItemInfo[] = [];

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
            const originalActivate = extension.activate;
            const newActivate = async (ctx: ExtensionContext) => {
                if (typeof originalActivate === 'function') {
                    await originalActivate.call(extension, ctx);
                }

                this.registerBlocks(extension.contributes.blocks, ctx);
                this.toolboxContent.push(extension.contributes.toolbox);
                if (ctx.workspace) this.updateToolbox(ctx.workspace);
            };
            const originalDeactivate = extension.deactivate;
            const newDeactivate = async (ctx: ExtensionContext) => {
                if (typeof originalDeactivate === 'function') {
                    await originalDeactivate.call(extension, ctx);
                }
                this.toolboxContent = this.toolboxContent.filter(content => content !== extension.contributes.toolbox);
                if (ctx.workspace) this.updateToolbox(ctx.workspace);
            };
            this.extensionContribution.set(id, {
                activate: newActivate,
                deactivate: newDeactivate,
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

    listExtensionMetadata() {
        return Array.from(this.extensionMetadata.values());
    }

    isExtensionActive(id: string): boolean {
        return this.activeExtensions.includes(id);
    }

    async activateExtension(id: string, ctx: ExtensionContext) {
        const extension = this.getExtension(id);
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        if (this.activeExtensions.includes(id)) return true;
        try {
            await extension.activate?.(ctx);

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
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        if (!this.activeExtensions.includes(id)) return true;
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
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        return extension.manifest.libraries?.[language] !== undefined;
    }

    getLibraries(id: string, language: string) {
        const extension = this.getExtension(id);
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        return extension.manifest.libraries?.[language];
    }

    updateLanguage(language: string) {
        const generator = this.generators[language];
        if (generator === undefined) throw new Error(`No generator found for language ${language}`);

        const handlers = this.activeExtensions
            .map(id => this.getExtension(id))
            .filter(ext => ext !== undefined)
            .map(ext => ext.contributes.generator[language])
            .filter((gen): gen is NonNullable<typeof gen> => gen !== undefined);
        const handlerKeys = handlers.flatMap(gen => Object.keys(gen));
        if (new Set(handlerKeys).size !== handlerKeys.length) {
            throw new ExtensionError(ExtensionErrorCode.EXT_DUPLICATE_GENERATOR_KEY, 'There are some keys defined more than once to handle a block type');
        }

        generator.registerBlockHandlers(handlers.reduce((prevGen, currGen) => Object.assign(prevGen, currGen), {}));
    }

    generateCode(language: string, workspace: Blockly.WorkspaceSvg) {
        if (this.generators[language] === undefined) throw new Error(`No generator found for language ${language}`);
        return this.generators[language].workspaceToCode(workspace);
    }

    /**
     * Applies frontend extension contributions to Blockly.
     */
    private registerBlocks(blocks: BlockContribution, ctx: ExtensionContext): void {
        const resolvedBlocks = typeof blocks === 'function' ? blocks(ctx) : blocks;
        const blockMap = Array.isArray(resolvedBlocks) ? Blockly.common.createBlockDefinitionsFromJsonArray(resolvedBlocks) : resolvedBlocks;

        Blockly.common.defineBlocks(blockMap);
    }

    /**
     * Updates a workspace toolbox with extension additions.
     */
    public refreshToolbox(workspace: Blockly.WorkspaceSvg): void {
        this.updateToolbox(workspace);
    }

    private updateToolbox(workspace: Blockly.WorkspaceSvg): void {
        workspace.updateToolbox({
            kind: 'categoryToolbox',
            contents: this.toolboxContent
        });
    }
}
