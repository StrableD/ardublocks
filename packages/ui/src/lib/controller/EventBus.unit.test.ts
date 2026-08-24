import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventBus } from './EventBus';

describe('EventBus Controller Unit Tests', () => {
    let eventBus: EventBus;

    beforeEach(() => {
        eventBus = new EventBus();
    });

    it('subscribes to and receives event emissions', () => {
        const callback = vi.fn();
        eventBus.on('codeChanged', callback);

        eventBus.emit('codeChanged', 'void setup() {}');

        expect(callback).toHaveBeenCalledTimes(1);
        expect(callback).toHaveBeenCalledWith('void setup() {}');
    });

    it('supports multiple listeners for the same event', () => {
        const listener1 = vi.fn();
        const listener2 = vi.fn();

        eventBus.on('workspaceChanged', listener1);
        eventBus.on('workspaceChanged', listener2);

        eventBus.emit('workspaceChanged', undefined);

        expect(listener1).toHaveBeenCalledTimes(1);
        expect(listener2).toHaveBeenCalledTimes(1);
    });

    it('handles events with no registered listeners gracefully', () => {
        expect(() => {
            eventBus.emit('initCompleted', undefined);
        }).not.toThrow();
    });

    it('correctly handles all defined event types', () => {
        const initCb = vi.fn();
        const wsSavedCb = vi.fn();
        const wsOpenedCb = vi.fn();
        const langCb = vi.fn();
        const extActCb = vi.fn();
        const extDeactCb = vi.fn();
        const serialCb = vi.fn();

        eventBus.on('initCompleted', initCb);
        eventBus.on('workspaceSaved', wsSavedCb);
        eventBus.on('workspaceOpened', wsOpenedCb);
        eventBus.on('languageChanged', langCb);
        eventBus.on('extensionActivated', extActCb);
        eventBus.on('extensionDeactivated', extDeactCb);
        eventBus.on('serialDataReceived', serialCb);

        eventBus.emit('initCompleted', undefined);
        eventBus.emit('workspaceSaved', { blocks: {} });
        eventBus.emit('workspaceOpened', { blocks: {} });
        eventBus.emit('languageChanged', 'arduino');
        eventBus.emit('extensionActivated', 'ext-servo');
        eventBus.emit('extensionDeactivated', 'ext-servo');
        eventBus.emit('serialDataReceived', 'Sensor: 42\n');

        expect(initCb).toHaveBeenCalledWith(undefined);
        expect(wsSavedCb).toHaveBeenCalledWith({ blocks: {} });
        expect(wsOpenedCb).toHaveBeenCalledWith({ blocks: {} });
        expect(langCb).toHaveBeenCalledWith('arduino');
        expect(extActCb).toHaveBeenCalledWith('ext-servo');
        expect(extDeactCb).toHaveBeenCalledWith('ext-servo');
        expect(serialCb).toHaveBeenCalledWith('Sensor: 42\n');
    });

    it('keeps different event channels strictly isolated', () => {
        const extLoadedCb = vi.fn();
        const extUnloadedCb = vi.fn();

        eventBus.on('extensionLoaded', extLoadedCb);
        eventBus.on('extensionUnloaded', extUnloadedCb);

        eventBus.emit('extensionLoaded', 'ext-display');

        expect(extLoadedCb).toHaveBeenCalledWith('ext-display');
        expect(extUnloadedCb).not.toHaveBeenCalled();
    });
});
