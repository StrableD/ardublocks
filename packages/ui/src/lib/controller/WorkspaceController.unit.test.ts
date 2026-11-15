import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WorkspaceController } from './WorkspaceController';
import { EventBus } from './EventBus';
import * as Blockly from 'blockly';

describe('WorkspaceController Unit Tests', () => {
    let eventBus: EventBus;
    let controller: WorkspaceController;
    let container: HTMLElement;

    beforeEach(() => {
        eventBus = new EventBus();
        controller = new WorkspaceController(eventBus);
        container = document.createElement('div');
        document.body.appendChild(container);
        vi.clearAllMocks();
    });

    it('throws error when accessing workspace or getState before attach', () => {
        expect(() => controller.getState()).toThrow('Workspace not initialized');
        expect(controller.current).toBeUndefined();
    });

    it('attaches workspace to DOM container and emits workspaceOpened', async () => {
        const openedSpy = vi.fn();
        eventBus.on('workspaceOpened', openedSpy);

        const promptMock = vi.fn();
        await controller.attach(container, 'light', promptMock);

        expect(controller.current).toBeDefined();
        expect(openedSpy).toHaveBeenCalledTimes(1);
    });

    it('serializes and restores workspace state via getState and loadState', async () => {
        await controller.attach(container, 'dark');

        const state = controller.getState();
        expect(state).toBeDefined();

        const loadedSpy = vi.fn();
        const changedSpy = vi.fn();
        eventBus.on('workspaceLoaded', loadedSpy);
        eventBus.on('workspaceChanged', changedSpy);

        controller.loadState(state);

        expect(loadedSpy).toHaveBeenCalledTimes(1);
        expect(changedSpy).toHaveBeenCalledTimes(1);
    });

    it('detaches workspace cleanly and emits workspaceSaved and workspaceClosed', async () => {
        await controller.attach(container, 'dark');

        const savedSpy = vi.fn();
        const closedSpy = vi.fn();
        eventBus.on('workspaceSaved', savedSpy);
        eventBus.on('workspaceClosed', closedSpy);

        await controller.detach();

        expect(controller.current).toBeUndefined();
        expect(savedSpy).toHaveBeenCalledTimes(1);
        expect(closedSpy).toHaveBeenCalledTimes(1);
    });

    it('detaching when not attached is a safe no-op', () => {
        const savedSpy = vi.fn();
        eventBus.on('workspaceSaved', savedSpy);

        expect(() => controller.detach()).not.toThrow();
        expect(savedSpy).not.toHaveBeenCalled();
    });

    it('re-attaching detaches previous workspace first', async () => {
        await controller.attach(container, 'dark');
        const firstWorkspace = controller.current;

        const container2 = document.createElement('div');
        document.body.appendChild(container2);

        await controller.attach(container2, 'light');
        const secondWorkspace = controller.current;

        expect(secondWorkspace).toBeDefined();
        expect(secondWorkspace).not.toBe(firstWorkspace);
    });

    it('setLocale re-renders blocks in place and does not emit workspaceChanged or workspaceLoaded', async () => {
        await controller.attach(container, 'dark');
        controller.current?.newBlock('text');

        const changedSpy = vi.fn();
        const loadedSpy = vi.fn();
        eventBus.on('workspaceChanged', changedSpy);
        eventBus.on('workspaceLoaded', loadedSpy);

        controller.setLocale('de');

        expect(changedSpy).not.toHaveBeenCalled();
        expect(loadedSpy).not.toHaveBeenCalled();
    });

    it('setLocale renders blocks in place without calling initSvg on already-rendered blocks', async () => {
        await controller.attach(container, 'dark');
        const block = controller.current?.newBlock('text');
        if (block) {
            block.initSvg();
            block.render();
            const initSvgSpy = vi.spyOn(block, 'initSvg');
            const renderSpy = vi.spyOn(block, 'render');

            controller.setLocale('de');

            expect(renderSpy).toHaveBeenCalled();
            expect(initSvgSpy).not.toHaveBeenCalled();
        }
    });
});
