/**
 * @fileoverview Controller responsible for real-time code generation from the Blockly workspace and language target switching.
 */

import type { CodingLanguage } from '@ardublocks/extensions/';
import type { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import type { EventBus } from './EventBus';
import type { CodeListener } from './types';
import type { WorkspaceController } from './WorkspaceController';

/**
 * Controller responsible for managing code generation from the workspace
 * and handling language updates.
 */
export class CodeController {
    /**
     * Creates a new CodeController instance.
     * @param runtime - The extension runtime used to generate code.
     * @param workspace - The workspace controller managing the current Blockly state.
     * @param eventBus - The event bus for cross-component communication.
     */
    constructor(
        private runtime: ExtensionRuntime,
        private workspace: WorkspaceController,
        private eventBus: EventBus
    ) {
        eventBus.on('workspaceChanged', () => {
            this.update();
        });
        eventBus.on('workspaceOpened', () => {
            this.update();
        });
        eventBus.on('languageChanged', language => {
            runtime.updateLanguage(language);
            this.update();
        });
    }

    /**
     * Generates new code from the current workspace state and emits a codeChanged event.
     */
    private update() {
        if (!this.workspace.current) {
            return;
        }
        const code = this.runtime.generateCode(this.workspace.current);
        this.eventBus.emit('codeChanged', code);
    }

    /**
     * Registers a listener for code change events.
     *
     * @param listener - Callback invoked when the generated code changes.
     */
    onCodeChanged(listener: CodeListener): () => void {
        return this.eventBus.on('codeChanged', listener);
    }

    /**
     * Changes the active coding language.
     *
     * @param language - The new language to switch to.
     */
    changeLanguage(language: CodingLanguage) {
        this.eventBus.emit('languageChanged', language);
    }
}
