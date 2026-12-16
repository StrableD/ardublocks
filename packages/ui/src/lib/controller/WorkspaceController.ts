/**
 * @fileoverview Controller managing the Blockly SVG workspace lifecycle, DOM injection, theme configuration, change tracking, and JSON serialization.
 */

import { logger } from '@ardublocks/logging/frontend';
import * as Blockly from 'blockly';
import { dialog, Events, inject, serialization, type WorkspaceSvg } from 'blockly';
import { loadBlocklyLocale } from './blocklyLocale';
import type { EventBus } from './EventBus';
import { darkTheme, lightTheme } from './theme';
import type { BlockGuiOptions, Callbacks, Theme, WorkspaceState } from './types';

/**
 * Controller for managing the Blockly workspace lifecycle, state serialization,
 * and theme application.
 */
export class WorkspaceController {
    /** The active Blockly SVG workspace instance. */
    private _workspace?: WorkspaceSvg;
    /** Cached workspace JSON state preserved across DOM attachments/detachments. */
    private savedState?: WorkspaceState;

    /**
     * Initializes the WorkspaceController and subscribes to workspace loaded events.
     *
     * @param eventBus - Central event bus.
     * @param options - Optional custom Blockly injection options.
     */
    constructor(
        private eventBus: EventBus,
        private options?: BlockGuiOptions
    ) {
        this.eventBus.on('workspaceLoaded', () => {
            this.eventBus.emit('workspaceChanged', undefined);
        });
    }

    /**
     * Injects Blockly into the provided DOM container element and sets up change listeners.
     *
     * @param workspaceElement - The HTML container element where Blockly will be injected.
     * @param activeTheme - The initial color theme ('light' or 'dark').
     * @param promptCallback - Optional custom dialog prompt handler.
     */
    async attach(workspaceElement: HTMLElement, activeTheme: Theme, promptCallback?: Callbacks['promptCallback']) {
        if (typeof globalThis !== 'undefined') {
            (globalThis as unknown as { Blockly?: typeof Blockly }).Blockly = Blockly;
        }
        if (promptCallback) {
            dialog.setPrompt(promptCallback);
        }
        if (this._workspace) {
            await this.detach();
        }
        if (typeof window !== 'undefined' && typeof window.AudioContext !== 'undefined') {
            interface PatchedAudioContextProto extends AudioContext {
                _safeDecodePatched?: boolean;
            }
            const proto = window.AudioContext.prototype as unknown as PatchedAudioContextProto;
            if (!proto._safeDecodePatched) {
                proto._safeDecodePatched = true;
                const origDecode = proto.decodeAudioData;
                proto.decodeAudioData = function (this: AudioContext, audioData: ArrayBuffer, success?: DecodeSuccessCallback, failure?: DecodeErrorCallback) {
                    return origDecode.call(this, audioData, success, failure).catch((err: unknown) => {
                        const errMsg = err instanceof Error ? err.message : String(err);
                        logger.warn('Audio decoding unavailable (system lacks audio codecs):', { error: errMsg });
                        if (failure && err instanceof DOMException) {
                            failure(err);
                        }
                        try {
                            return this.createBuffer(1, 1, 22050);
                        } catch {
                            return Promise.reject(err);
                        }
                    });
                };
            }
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
            if (e.isUiEvent || e.type === Events.FINISHED_LOADING || this._workspace?.isDragging()) {
                return;
            }
            this.eventBus.emit('workspaceChanged', undefined);
        });
        this.eventBus.emit('workspaceOpened', this.savedState);
        if (this.savedState) {
            this.loadState(this.savedState);
        }
    }

    /**
     * Serializes the current workspace state and safely disposes of the Blockly SVG instance.
     */
    async detach() {
        if (this._workspace) {
            try {
                this.savedState = this.getState();
                this.eventBus.emit('workspaceSaved', this.savedState);
            } catch {
                // Ignore serialization error if workspace is in an unstable state
            }
            await this.eventBus.emitAsync('workspaceClosing', this.savedState);
            this._workspace.dispose();
            this._workspace = undefined;
            this.eventBus.emit('workspaceClosed', this.savedState);
        }
    }

    /**
     * Serializes the current workspace blocks and variables into a JSON object.
     *
     * @returns The serialized workspace state object.
     */
    getState(): WorkspaceState {
        return serialization.workspaces.save(this.workspace);
    }

    /**
     * Clears the current workspace and restores blocks from a serialized state object.
     *
     * @param state - The serialized workspace JSON object to load.
     */
    loadState(state: WorkspaceState) {
        Events.disable();
        try {
            this.workspace.clear();
            serialization.workspaces.load(state, this.workspace, undefined);
        } finally {
            Events.enable();
        }
        this.eventBus.emit('workspaceLoaded', undefined);
    }

    /**
     * Updates the active Blockly core locale and refreshes workspace blocks in place.
     *
     * @param locale - Target locale tag (e.g. 'en', 'de').
     */
    setLocale(locale: string) {
        loadBlocklyLocale(locale, Blockly);
        if (this._workspace) {
            Events.disable();
            try {
                for (const block of this._workspace.getAllBlocks(false)) {
                    if (block.rendered) {
                        block.render();
                    }
                }
            } finally {
                Events.enable();
            }
        }
    }

    /**
     * Internal getter ensuring the workspace instance is initialized before access.
     *
     * @throws Error if the workspace is not currently initialized.
     */
    private get workspace(): WorkspaceSvg {
        if (!this._workspace) {
            throw new Error('Workspace not initialized');
        }
        return this._workspace;
    }

    /**
     * Gets the active Blockly SVG workspace instance, or undefined if detached.
     */
    get current(): WorkspaceSvg | undefined {
        return this._workspace;
    }
}
