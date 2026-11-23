import type { ExtensionRuntime } from '@ardublocks/extensions/frontend';
import type * as Blockly from 'blockly';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CodeController } from './CodeController';
import { EventBus } from './EventBus';
import type { WorkspaceController } from './WorkspaceController';

describe('CodeController Unit Tests', () => {
    let mockRuntime: Partial<ExtensionRuntime>;
    let mockWorkspace: Partial<WorkspaceController>;
    let eventBus: EventBus;
    let controller: CodeController;

    beforeEach(() => {
        eventBus = new EventBus();
        mockWorkspace = {
            current: { id: 'workspace-1' } as unknown as Blockly.WorkspaceSvg
        };
        mockRuntime = {
            generateCode: vi.fn().mockReturnValue('void setup() {}\nvoid loop() {}\n'),
            updateLanguage: vi.fn().mockResolvedValue(undefined)
        };

        controller = new CodeController(mockRuntime as ExtensionRuntime, mockWorkspace as WorkspaceController, eventBus);
    });

    it('generates code and emits codeChanged on workspaceChanged event', () => {
        const spy = vi.fn();
        controller.onCodeChanged(spy);

        eventBus.emit('workspaceChanged', undefined);

        expect(mockRuntime.generateCode).toHaveBeenCalledWith(mockWorkspace.current);
        expect(spy).toHaveBeenCalledWith('void setup() {}\nvoid loop() {}\n');
    });

    it('generates code on workspaceOpened event', () => {
        const spy = vi.fn();
        controller.onCodeChanged(spy);

        eventBus.emit('workspaceOpened', undefined);

        expect(mockRuntime.generateCode).toHaveBeenCalledWith(mockWorkspace.current);
        expect(spy).toHaveBeenCalledWith('void setup() {}\nvoid loop() {}\n');
    });

    it('updates runtime language and regenerates code when changeLanguage is called', () => {
        const spy = vi.fn();
        controller.onCodeChanged(spy);

        controller.changeLanguage('arduino');

        expect(mockRuntime.updateLanguage).toHaveBeenCalledWith('arduino');
        expect(mockRuntime.generateCode).toHaveBeenCalledWith(mockWorkspace.current);
        expect(spy).toHaveBeenCalledWith('void setup() {}\nvoid loop() {}\n');
    });
});
