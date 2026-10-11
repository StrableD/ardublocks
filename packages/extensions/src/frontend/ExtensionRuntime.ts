import type { ArduinoService } from '@ardublocks/arduino-cli/frontend';
import type { DeviceService } from '@ardublocks/devices/frontend';
import { Runtime, type RuntimeOptions, type Transport } from '@ardublocks/link/frontend/api';
import * as Blockly from 'blockly';
import type { CodeGenerator } from '../generators';
import type { CodingLanguage } from '../manifest';
import type { Extension } from '../sdk';
import { ExtensionClient } from './ExtensionClient';
import { ExtensionRegister } from './register';

function unwrapExtensionModule(module: unknown): Extension {
    let candidate = module as Record<string, unknown> | undefined;

    while (candidate && typeof candidate === 'object' && candidate.default && typeof candidate.default === 'object') {
        candidate = candidate.default as Record<string, unknown>;
    }

    return candidate as unknown as Extension;
}

export class ExtensionRuntime extends Runtime {
    public readonly client: ExtensionClient;
    private register?: ExtensionRegister;
    private activeLanguage: string = 'arduino';

    private options?: ExtensionRuntimeOptions;

    constructor(transport?: Transport) {
        super();
        this.client = new ExtensionClient(transport);
    }

    async init(options: ExtensionRuntimeOptions) {
        this.options = options;
        this.register = new ExtensionRegister(options.generators);
        await this.loadExtensionMetadata();
    }

    public async loadExtensionMetadata() {
        if (this.register === undefined) throw Error('ExtensionRuntime not properly initialized yet!');
        const register = this.register;

        const extensions = await this.client.list();
        extensions.forEach(extension => register.registerExtensionMetadata(extension));
    }

    async loadExtension(id: string) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        const metadata = this.register.getExtensionMetadata(id);
        if (metadata === undefined) throw Error(`Extension with id '${id}' not found.`);

        let extensionModule: any;
        // @ts-ignore
        const isWails = typeof window !== 'undefined' && window.wails !== undefined;
        let extensionUrl: string | undefined;

        if (isWails) {
            const [bundleString, ok] = await this.client.getBundle(id);
            if (!ok || !bundleString) {
                throw new Error(`Extension bundle for '${id}' not found.`);
            }
            const blob = new Blob([bundleString], { type: 'application/javascript' });
            extensionUrl = URL.createObjectURL(blob);
            extensionModule = await import(/* @vite-ignore */ extensionUrl);
        } else {
            const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
            extensionModule = await import(/* @vite-ignore */ `${baseUrl}/extensions/${id}/index.js`);
        }

        try {
            const extension = unwrapExtensionModule(extensionModule);
            this.register.registerExtension({
                ...extension,
                ...metadata
            });
        } finally {
            if (extensionUrl) {
                URL.revokeObjectURL(extensionUrl);
            }
        }
    }

    async unloadExtension(id: string) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        this.register.unregisterExtension(id);
    }

    async listExtensionMetadata() {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        return this.register.listExtensionMetadata();
    }

    async getExtensionMetadata(id: string) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        return this.register.getExtensionMetadata(id);
    }

    hasLibraries(id: string) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        return this.register.hasLibraries(id, this.activeLanguage);
    }

    getLibraries(id: string) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');

        return this.register.getLibraries(id, this.activeLanguage) || [];
    }

    isExtensionLoaded(id: string): boolean {
        return this.register?.isExtensionLoaded(id) ?? false;
    }

    isExtensionActive(id: string): boolean {
        return this.register?.isExtensionActive(id) ?? false;
    }

    listActiveExtensions(): string[] {
        return this.register?.listActiveExtensions() ?? [];
    }

    async activateExtension(id: string, workspace?: Blockly.WorkspaceSvg) {
        if (this.register === undefined || this.options === undefined) throw Error('ExtensionRuntime not properly initialized yet!');

        try {
            await this.register.activateExtension(id, {
                workspace: workspace as Blockly.WorkspaceSvg,
                Blockly: Blockly,
                services: this.options.services
            });
            this.register.updateLanguage(this.activeLanguage);
        } catch (error) {
            throw Error('Extension could not be activated', { cause: error });
        }
    }

    async deactivateExtension(id: string, workspace?: Blockly.WorkspaceSvg) {
        if (this.register === undefined || this.options === undefined) throw Error('ExtensionRuntime not properly initialized yet!');

        try {
            await this.register.deactivateExtension(id, {
                workspace: workspace as Blockly.WorkspaceSvg,
                Blockly: Blockly,
                services: this.options.services
            });
            this.register.updateLanguage(this.activeLanguage);
        } catch (error) {
            throw Error('Extension could not be deactivated', { cause: error });
        }
    }

    getActiveLanguage() {
        return this.activeLanguage;
    }

    async updateLanguage(language: CodingLanguage) {
        if (this.register === undefined || this.options === undefined) throw Error('ExtensionRuntime not properly initialized yet!');

        if (this.options.generators[language] === undefined) throw new Error('Unsupported coding language');

        try {
            this.register.updateLanguage(language);
            this.activeLanguage = language;
        } catch (error) {
            throw Error("Language couldn't be updated", { cause: error });
        }
    }

    generateCode(workspace: Blockly.WorkspaceSvg) {
        if (this.register === undefined) throw new Error('ExtensionRuntime not properly initialized yet!');
        return this.register.generateCode(this.activeLanguage, workspace);
    }

    refreshToolbox(workspace: Blockly.WorkspaceSvg) {
        if (this.register === undefined) throw Error('ExtensionRuntime not properly initialized yet!');
        this.register.refreshToolbox(workspace);
    }
}

export interface ExtensionRuntimeOptions extends RuntimeOptions {
    generators: Record<CodingLanguage, CodeGenerator>;
    services: {
        arduino: ArduinoService;
        device: DeviceService;
    };
}
