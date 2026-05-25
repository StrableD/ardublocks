import * as Blockly from 'blockly/core';
import type { BlockDefinition, FrontendExtension, FrontendExtensionMetadata } from './types';
import { Extension, ExtensionContext } from '../sdk';
import { CodeGenerator } from '../generators/';
import { ExtensionError, ExtensionErrorCode } from '../errors';

export class ExtensionRegister {
    private extensionMetadata: Map<string, FrontendExtensionMetadata> = new Map();
    private extensionContribution: Map<string, Extension> = new Map();
    private activeExtensions: string[] = [];
    private toolboxContent: Blockly.utils.toolbox.ToolboxItemInfo[] = [];

    constructor(
        private workspace: Blockly.WorkspaceSvg,
        private generators: Record<string, CodeGenerator>
    ) {}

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

                this.registerBlocks(extension.contributes.blocks);
                this.toolboxContent.push(extension.contributes.toolbox);
                this.updateToolbox();
            };
            const originalDeactivate = extension.deactivate;
            const newDeactivate = async (ctx: ExtensionContext) => {
                if (typeof originalDeactivate === 'function') {
                    await originalDeactivate.call(extension, ctx);
                }
                this.toolboxContent = this.toolboxContent.filter(content => content !== extension.contributes.toolbox);
                this.updateToolbox();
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

    activateExtension(id: string, ctx: ExtensionContext) {
        const extension = this.getExtension(id);
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        if (this.activeExtensions.includes(id)) return true;
        try {
            extension.activate(ctx);
            this.activeExtensions.push(id);
            return true;
        } catch (error) {
            throw Error('Extension activation failed', { cause: error });
        }
    }

    deactivateExtension(id: string, ctx: ExtensionContext) {
        const extension = this.getExtension(id);
        if (extension === undefined) throw Error(`Extension with id '${id}' not found.`);
        if (!this.activeExtensions.includes(id)) return true;
        try {
            extension.deactivate(ctx);
            this.activeExtensions = this.activeExtensions.filter(entry => entry !== id);
            return true;
        } catch (error) {
            throw Error('Extension deactivation failed', { cause: error });
        }
    }

    updateLanguage(language: string) {
        const generator = this.generators[language];
        if (generator === undefined) throw new Error(`No generator found for language ${language}`);

        const handlers = this.activeExtensions
            .map(id => this.getExtension(id))
            .filter(ext => ext !== undefined)
            .map(ext => ext.contributes.generator[language])
            .filter(gen => gen !== undefined);
        if (!handlers.flatMap(gen => Object.keys(gen)).every((element, index, array) => !array.splice(index, 1).includes(element)))
            throw new ExtensionError(ExtensionErrorCode.EXT_DUPLICATE_GENERATOR_KEY, 'There are some keys defined more than once to handle a block type');

        generator.registerBlockHandlers(handlers.reduce((prevGen, currGen) => Object.assign(prevGen, currGen)));
    }

    generateCode(language: string, workspace: Blockly.WorkspaceSvg) {
        if (this.generators[language] === undefined) throw new Error(`No generator found for language ${language}`);
        return this.generators[language].workspaceToCode(workspace);
    }

    /**
     * Applies frontend extension contributions to Blockly.
     */
    /**
     * Registers block definitions into Blockly.
     */
    private registerBlocks(blocks: Record<string, BlockDefinition>): void {
        Blockly.common.defineBlocks(blocks);
    }

    /**
     * Updates a workspace toolbox with extension additions.
     */
    private updateToolbox(): void {
        this.workspace.updateToolbox({
            kind: 'categoryToolbox',
            contents: this.toolboxContent
        });
    }
}
