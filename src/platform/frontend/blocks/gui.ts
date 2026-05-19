import * as Blockly from 'blockly/core';
import { registerToolbox, toolbox } from './toolbox';
import { theme } from './theme';
import { load, save } from './serialization';
import { GuiCodeGenerator, Generators } from './generators';
import { defineBlocks } from './blocks';
import { createClients } from '@/features/link/frontend';
import { loadFrontendExtensionModule, loadFrontendExtensionModuleFromCode, unloadFrontendExtensionModule, type LoadedExtensionModule } from '@/features/extensions/frontend/builtinBootstrap';
import { FrontendExtensionRuntime } from '@/features/extensions/frontend/FrontendExtensionRuntime';
import { ExtensionClient } from '@/features/extensions/frontend';
import { ArduinoClient } from '@/features/arduino-cli/frontend';
import { DeviceClient } from '@/features/devices/frontend';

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
    private extensionModules = new Map<string, LoadedExtensionModule>();
    private clients?: {
        extension?: ExtensionClient;
        arduino?: ArduinoClient;
        device?: DeviceClient;
    };

    private constructor(workspace: Blockly.WorkspaceSvg, codeElement: HTMLElement, language?: string, clients?: { extension?: ExtensionClient; arduino?: ArduinoClient; device?: DeviceClient; }) {
        this.workspace = workspace;
        this.codeElement = codeElement;
        this.codeGenerator = language && codeGenerators[language] ? codeGenerators[language] : codeGenerators['arduino'];
        this.clients = clients;
        defineBlocks(language);
        registerToolbox(this.workspace, language);

        load(this.workspace);
        this.updateCode();

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent) return;
            save(this.workspace);
        });

        this.workspace.addChangeListener((e: Blockly.Events.Abstract) => {
            if (e.isUiEvent || e.type === Blockly.Events.FINISHED_LOADING || this.workspace.isDragging()) return;
            this.updateCode();
        });
    }

    /** List available extensions from backend. */
    public async listAvailableExtensions() {
        if (!this.clients?.extension) return [];
        return await this.clients.extension.list();
    }

    /** Load and register a frontend extension module by id (from backend catalog). */
    public async loadExtension(id: string) {
        if (!this.clients?.extension) return false;
        if (this.extensionModules.has(id)) return true;
        const catalog = await this.clients.extension.list();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const entry = catalog.find((c: any) => c.manifest.id === id);
        if (!entry) return false;
        
        let loaded = null as LoadedExtensionModule | null;
        if (this.clients?.extension && typeof (this.clients.extension as any).bundle === 'function') {
            try {
                const bundleCode = await (this.clients.extension as any).bundle(entry.manifest.id);
                loaded = await loadFrontendExtensionModuleFromCode(bundleCode as string);
            } catch (e) {
                console.warn('Failed to fetch extension bundle via client, falling back to HTTP fetch', id, e);
            }
        }
        if (!loaded) {
            loaded = await loadFrontendExtensionModule(entry);
        }
        
        if (!loaded) return false;
        
        const mod = loaded.module;
        const contribution = {
            blockDefinitions: mod.blocks ?? {},
            toolboxCategories: mod.toolbox ? [mod.toolbox] : [],
            generatorHandlers: { arduino: mod.generator ?? {} }
        };
        FrontendExtensionRuntime.getInstance().registerExtension({ manifest: entry.manifest, contribution });
        this.extensionModules.set(id, loaded);
        if (typeof mod.activate === 'function') {
            try {
                await mod.activate();
            } catch (e) {
                console.warn('Extension activate failed', id, e);
            }
        }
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
        defineBlocks(language);
        registerToolbox(this.workspace, language);
        if (!codeGenerators[language]) {
            throw new Error(`No code generator found for language: ${language}`);
        }
        this.codeGenerator = codeGenerators[language];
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
            const extensionClient = clients.extension;
            if (extensionClient && typeof extensionClient.list === 'function') {
                const catalog = await extensionClient.list();
                for (const entry of catalog) {
                    let loaded = null as LoadedExtensionModule | null;
                    if (extensionClient && typeof (extensionClient as any).bundle === 'function') {
                        try {
                            const bundleCode = await (extensionClient as any).bundle(entry.manifest.id);
                            loaded = await loadFrontendExtensionModuleFromCode(bundleCode as string);
                        } catch (e) {
                            console.warn('Failed to load extension bundle via client, falling back to HTTP fetch', entry.manifest.id, e);
                        }
                    }
                    if (!loaded) {
                        loaded = await loadFrontendExtensionModule(entry);
                    }
                    if (!loaded) {
                        continue;
                    }
                    const localModule = loaded.module;
                    const contribution = {
                        blockDefinitions: localModule.blocks ?? {},
                        toolboxCategories: localModule.toolbox ? [localModule.toolbox] : [],
                        generatorHandlers: { arduino: localModule.generator ?? {} }
                    };
                    FrontendExtensionRuntime.getInstance().registerExtension({ manifest: entry.manifest, contribution });
                    // Store reference for later unloading
                    this.instance!.extensionModules.set(entry.manifest.id, loaded);
                }
            }
        } catch (e) {
            console.warn('Failed to load extensions from backend:', e);
        }

        return this.instance;
    }
}
