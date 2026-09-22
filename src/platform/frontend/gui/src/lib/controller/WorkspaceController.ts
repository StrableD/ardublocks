import { dialog, Events, inject, serialization, type WorkspaceSvg } from "blockly";
import type { EventBus } from "./EventBus";
import type { BlockGuiOptions, Callbacks, Theme, WorkspaceState } from "./types";
import { darkTheme, lightTheme } from "./theme";


/**
 * Controller for managing the Blockly workspace lifecycle, state serialization,
 * and theme application.
 */
export class WorkspaceController {
    private _workspace?: WorkspaceSvg;
    private savedState?: WorkspaceState;

    /**
     * Creates a new WorkspaceController instance.
     * @param eventBus - The application event bus.
     * @param options - Additional options for configuring the Blockly workspace.
     */
    constructor(
        private eventBus: EventBus,
        private options?: BlockGuiOptions
    ) {
        this.eventBus.on("workspaceLoaded", ()=> {
            this.eventBus.emit("workspaceChanged", undefined)
        })
    }

    /**
     * Attaches and injects the Blockly workspace into a DOM element.
     * 
     * @param workspaceElement - The HTML element to mount the workspace into.
     * @param activeTheme - The theme to apply ('light' or 'dark').
     * @param promptCallback - Optional callback for handling custom prompts.
     */
    async attach(workspaceElement: HTMLElement, activeTheme: Theme, promptCallback?: Callbacks['promptCallback']) {
        if (promptCallback) {
            dialog.setPrompt(promptCallback);
        }
        if (this._workspace) {
            await this.detach();
        }
        this._workspace = inject(workspaceElement, {
            toolbox: {
                kind: 'categoryToolbox',
                contents: []
            },
            renderer: 'zelos',
            theme: activeTheme === 'light' ? lightTheme : darkTheme,
            media: 'media/',
            sounds: true,
            ...this.options
        });

        this._workspace.addChangeListener((e: Events.Abstract) => {
            if (e.isUiEvent || e.type === Events.FINISHED_LOADING || this._workspace?.isDragging()) return;
            this.eventBus.emit('workspaceChanged', undefined);
        });
        this.eventBus.emit('workspaceOpened', this.savedState);
        if (this.savedState) {
            this.loadState(this.savedState);
        }
    }

    /**
     * Detaches and disposes of the current Blockly workspace, saving its state beforehand.
     */
    async detach() {
        if (this._workspace) {
            try {
                this.savedState = this.getState()
                this.eventBus.emit("workspaceSaved", this.savedState)
            } catch {
                // Ignore
            }
            await this.eventBus.emitAsync('workspaceClosing', this.savedState);
            this._workspace.dispose()
            this._workspace = undefined
            this.eventBus.emit('workspaceClosed', this.savedState);
        }
    }

    /**
     * Serializes the current state of the workspace.
     * 
     * @returns The serialized workspace state.
     */
    getState() {
        return serialization.workspaces.save(this.workspace)
    }

    /**
     * Loads a serialized state into the active workspace.
     * 
     * @param state - The serialized workspace state to load.
     */
    loadState(state: WorkspaceState) {
        Events.disable()
        try {
            this.workspace.clear()
            serialization.workspaces.load(state, this.workspace, undefined)
        } finally {
            Events.enable()
        }
        this.eventBus.emit("workspaceLoaded", undefined)
    }

    /**
     * Internal helper to assert the workspace is initialized before accessing it.
     */
    private get workspace() {
        if (!this._workspace) {
            throw new Error('Workspace not initialized');
        }
        return this._workspace
    }

    /**
     * Exposes the currently active WorkspaceSvg instance.
     */
    get current() {

        return this._workspace;
    }
}