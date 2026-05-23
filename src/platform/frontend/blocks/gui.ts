import * as Blockly from 'blockly/core';
import { registerToolbox, toolbox } from './toolbox';
import { theme } from './theme';
import { load, save } from './serialization';
import { GuiCodeGenerator, Generators } from './generators';
import { defineBlocks } from './blocks';
import { createClients } from '@/features/link/frontend';
import { loadFrontendExtensionModuleFromCode, unloadFrontendExtensionModule, type LoadedExtensionModule } from '@/features/extensions/frontend/builtinBootstrap';
import { FrontendExtensionRuntime } from '@/features/extensions/frontend/FrontendExtensionRuntime';
import { ExtensionFrontendState } from '@/features/extensions/frontend/state';
import { ExtensionClient } from '@/features/extensions/frontend';
import type { ExtensionCatalogEntry, ExtensionOrigin } from '@/features/extensions/manifest';
import { ArduinoClient } from '@/features/arduino-cli/frontend';
import { DeviceClient } from '@/features/devices/frontend';

type PreloadedExtension = {
    entry: ExtensionCatalogEntry;
    loaded: LoadedExtensionModule;
};

async function preloadBuiltinAndFirstPartyExtensions(extensionClient?: ExtensionClient): Promise<PreloadedExtension[]> {
    if (!extensionClient) return [];

    const catalog = await extensionClient.list();
    const preloadedExtensions: PreloadedExtension[] = [];

    for (const entry of catalog) {
        if (entry.origin === 'third-party') {
            continue;
        }

        try {
            const bundleCode = await extensionClient.bundle(entry.manifest.id);
            const loaded = await loadFrontendExtensionModuleFromCode(bundleCode);
            if (loaded) {
                preloadedExtensions.push({ entry, loaded });
            }
        } catch (error) {
            console.warn('Failed to preload extension bundle', entry.manifest.id, error);
        }
    }

    return preloadedExtensions;
}

type Callbacks = {
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

type BlockGuiOptions = Blockly.BlocklyOptions &
    Partial<Callbacks> & {
        language?: string;
        clients?: {
            extension?: ExtensionClient;
            arduino?: ArduinoClient;
            device?: DeviceClient;
        };
    };

const codeGenerators: { [language: string]: GuiCodeGenerator } = {
    arduino: Generators.Arduino
    // Add more languages and their corresponding code generators here
};

export class BlockGui {
    private static instance: BlockGui | null = null;
    private workspace: Blockly.WorkspaceSvg;
    private codeElement: HTMLElement;
    private codeGenerator: GuiCodeGenerator;
    private activeLanguage: string;
    private extensionModules = new Map<string, LoadedExtensionModule>();
    private extensionOrigins = new Map<string, ExtensionOrigin>();
    private activatedExtensions = new Set<string>();
    private clients?: {
        extension?: ExtensionClient;
        arduino?: ArduinoClient;
        device?: DeviceClient;
    };

    private constructor(workspace: Blockly.WorkspaceSvg, codeElement: HTMLElement, language?: string, clients?: { extension?: ExtensionClient; arduino?: ArduinoClient; device?: DeviceClient; }) {
        this.workspace = workspace;
        this.codeElement = codeElement;
        this.activeLanguage = language && codeGenerators[language] ? language : 'arduino';
        this.codeGenerator = codeGenerators[this.activeLanguage];
        this.clients = clients;
        ExtensionFrontendState.getInstance().setActiveLanguage(this.activeLanguage);

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent) return;
            save(this.workspace);
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || this.workspace.isDragging()) return;
            this.updateCode();
        });
    }

    /** Restores saved workspace state after extensions have been registered and activated. */
    public initializeWorkspace() {
        load(this.workspace);
        this.updateCode();
    }

    /** List available extensions from backend. */
    public async listAvailableExtensions() {
        if (!this.clients?.extension) return [];
        return await this.clients.extension.list();
    }

    /** Loads builtin and first-party extensions from the backend catalog. */
    public async loadAvailableExtensions() {
        if (!this.clients?.extension) return;
        const catalog = await this.listAvailableExtensions();
        for (const entry of catalog) {
            if (entry.origin === 'third-party') {
                continue;
            }
            await this.loadExtensionFromCatalogEntry(entry, { activate: false });
        }
    }

    /** Activates all builtin extensions that were already loaded. */
    public async activateBuiltinExtensions() {
        if (!this.clients?.extension) return;
        const catalog = await this.listAvailableExtensions();
        for (const entry of catalog) {
            if (entry.origin !== 'builtin') {
                continue;
            }
            await this.activateExtension(entry.manifest.id);
        }
    }

    /** Load and register a frontend extension module by id (from backend catalog). */
    public async loadExtension(id: string, options?: { activate?: boolean }) {
        if (!this.clients?.extension) return false;
        if (this.extensionModules.has(id)) {
            if (options?.activate !== false) {
                await this.activateExtension(id);
            }
            return true;
        }
        const catalog = await this.clients.extension.list();
        const entry = catalog.find((c: ExtensionCatalogEntry) => c.manifest.id === id);
        if (!entry) return false;

        const loaded = await this.loadExtensionFromCatalogEntry(entry, { activate: options?.activate !== false });
        return loaded !== null;
    }

    private async loadExtensionFromCatalogEntry(entry: ExtensionCatalogEntry, options?: { activate?: boolean }) {
        if (this.extensionModules.has(entry.manifest.id)) {
            if (options?.activate !== false) {
                await this.activateExtension(entry.manifest.id);
            }
            return this.extensionModules.get(entry.manifest.id) ?? null;
        }

        let loaded = null as LoadedExtensionModule | null;
        if (this.clients?.extension && typeof this.clients.extension.bundle === 'function') {
            try {
                const bundleCode = await this.clients.extension.bundle(entry.manifest.id);
                loaded = await loadFrontendExtensionModuleFromCode(bundleCode);
            } catch (e) {
                console.warn('Failed to fetch extension bundle via client, falling back to HTTP fetch', entry.manifest.id, e);
            }
        }

        if (!loaded) return null;

        this.registerLoadedExtension(entry, loaded);
        if (options?.activate !== false) {
            await this.activateExtension(entry.manifest.id);
        }
        return loaded;
    }

    private registerLoadedExtension(entry: ExtensionCatalogEntry, loaded: LoadedExtensionModule): void {
        const mod = loaded.module;
        const contribution = {
            blockDefinitions: mod.blocks ?? {},
            toolboxCategories: mod.toolbox ? [mod.toolbox] : [],
            generatorHandlers: { arduino: mod.generator ?? {} }
        };
        FrontendExtensionRuntime.getInstance().registerExtension({ manifest: entry.manifest, contribution });
        this.extensionModules.set(entry.manifest.id, loaded);
        this.extensionOrigins.set(entry.manifest.id, entry.origin);
    }

    private registerPreloadedExtensions(preloadedExtensions: PreloadedExtension[]): void {
        for (const { entry, loaded } of preloadedExtensions) {
            this.registerLoadedExtension(entry, loaded);
        }
    }

    public async activateExtension(id: string) {
        if (this.activatedExtensions.has(id)) {
            return true;
        }
        const loaded = this.extensionModules.get(id);
        if (!loaded) {
            return false;
        }
        const mod = loaded.module;
        if (typeof mod.activate === 'function') {
            try {
                await mod.activate(this.workspace);
            } catch (e) {
                console.warn('Extension activate failed', id, e);
                return false;
            }
        }
        this.activatedExtensions.add(id);
        return true;
    }

    /** Deactivate and unregister an extension by id. */
    public async unloadExtension(id: string) {
        const runtime = FrontendExtensionRuntime.getInstance();
        const registered = runtime.listRegisteredExtensions().find(m => m.id === id);
        if (!registered) return false;
        const loaded = this.extensionModules.get(id);
        if (loaded) {
            const mod = loaded.module;
            if (mod && typeof mod.deactivate === 'function') {
                try {
                    await mod.deactivate();
                } catch (e) {
                    console.warn('Extension deactivate failed', id, e);
                }
            }
            // Clean up the blob URL
            unloadFrontendExtensionModule(loaded);
        }
        runtime.unregisterExtensionById(id);
        this.extensionModules.delete(id);
        this.extensionOrigins.delete(id);
        this.activatedExtensions.delete(id);
        return true;
    }

    /** List registered extensions in the runtime. */
    public listRegisteredExtensions() {
        return FrontendExtensionRuntime.getInstance().listRegisteredExtensions();
    }

    /** Device/client wrappers */
    public async listDevices() {
        if (!this.clients?.device) return [];
        return await this.clients.device.list();
    }

    public async getDeviceByFqbn(fqbn: string) {
        if (!this.clients?.device) return null;
        return await this.clients.device.getByFqbn(fqbn);
    }

    /** Arduino wrappers */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async arduinoInit(options?: any) {
        if (!this.clients?.arduino) return;
        return await this.clients.arduino.init(options);
    }

    public async arduinoIsReady() {
        if (!this.clients?.arduino) return false;
        return await this.clients.arduino.isReady();
    }

    public async arduinoListBoards() {
        if (!this.clients?.arduino) return [];
        return await this.clients.arduino.listBoards();
    }

    public async arduinoListInstalledDevices() {
        if (!this.clients?.arduino) return [];
        return await this.clients.arduino.listInstalledDevices();
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async arduinoCompile(code: string, board: any) {
        if (!this.clients?.arduino) return null;
        return await this.clients.arduino.compileCode(code, board);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async arduinoUpload(buildPath: string, board: any) {
        if (!this.clients?.arduino) return null;
        return await this.clients.arduino.uploadCode(buildPath, board);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async arduinoOpenSerial(onData: (data: string) => void, options?: any) {
        if (!this.clients?.arduino) return null;
        // note: remote client may not support callback wiring; this is best-effort
        return await this.clients.arduino.openSerial(onData, options);
    }

    public async arduinoCloseSerial() {
        if (!this.clients?.arduino) return null;
        return await this.clients.arduino.closeSerial();
    }

    public async arduinoSendSerial(data: string) {
        if (!this.clients?.arduino) return null;
        return await this.clients.arduino.sendSerial(data);
    }

    private updateCode() {
        const code = this.codeGenerator.workspaceToCode(this.workspace); //TODO: Implement some way to get the blocks to warn the user about (for Arduino mostly those not attached to a loop, setup or function block)
        this.codeElement.textContent = code;
        // if (warnings) {
        //     console.warn('Code generation warnings:', warnings);
        // }
    }

    public changeLanguage(language: string) {
        this.activeLanguage = codeGenerators[language] ? language : 'arduino';
        ExtensionFrontendState.getInstance().setActiveLanguage(this.activeLanguage);
        defineBlocks(this.activeLanguage);
        registerToolbox(this.workspace, this.activeLanguage);
        if (!codeGenerators[this.activeLanguage]) {
            throw new Error(`No code generator found for language: ${language}`);
        }
        this.codeGenerator = codeGenerators[this.activeLanguage];
        this.updateCode();
    }

    public static async init(workspaceElement: HTMLElement, codeElement: HTMLElement, options?: BlockGuiOptions): Promise<BlockGui> {
        if (this.instance) {
            return this.instance;
        }
        if (options?.promptCallback) {
            Blockly.dialog.setPrompt(options.promptCallback);
        }

        const clients = options?.clients || await createClients();

        const workspace = Blockly.inject(workspaceElement, {
            toolbox: toolbox,
            renderer: 'zelos',
            theme: theme,
            media: 'media/',
            sounds: true,
            ...options
        });
        this.instance = new BlockGui(workspace, codeElement, options?.language, clients);

        // Query backend for available extensions and register matching local modules.
        // Do this after instance creation so we can store module references
        try {
            await this.instance.loadAvailableExtensions();
            await this.instance.activateBuiltinExtensions();
        } catch (e) {
            console.warn('Failed to load extensions from backend:', e);
        } finally {
            this.instance.initializeWorkspace();
        }

        return this.instance;
    }
}
