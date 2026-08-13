import { dialog, Events, inject, serialization, type WorkspaceSvg } from "blockly";
import type { EventBus } from "./EventBus";
import type { BlockGuiOptions, Callbacks, Theme, WorkspaceState } from "./types";
import { darkTheme, lightTheme } from "./theme";


export class WorkspaceController {
    private _workspace?: WorkspaceSvg;
    private savedState?: WorkspaceState;

    constructor(
        private eventBus: EventBus,
        private options?: BlockGuiOptions
    ) {
        this.eventBus.on("workspaceLoaded", ()=> {
            this.eventBus.emit("workspaceChanged", undefined)
        })
    }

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

    getState() {
        return serialization.workspaces.save(this.workspace)
    }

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

    private get workspace() {
        if (!this._workspace) {
            throw new Error('Workspace not initialized');
        }
        return this._workspace
    }

    get current() {

        return this._workspace;
    }
}