import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LogLevel } from '../../src/api';
import { LoggingClient } from '../../src/frontend/LoggingClient';

// Mock the Wails bindings
vi.mock('../../src/bindings/ardublocks/packages/logging/backend/loggingservice', () => ({
    Log: vi.fn().mockResolvedValue(undefined)
}));

import { Log } from '../../src/bindings/ardublocks/packages/logging/backend/loggingservice';

describe('Logging API Positive Flow Integration (Wails)', () => {
    it('successfully sends a log from frontend to backend via Wails binding', async () => {
        const client = new LoggingClient();

        await expect(client.info('Test log message', { key: 'value' })).resolves.not.toThrow();

        expect(Log).toHaveBeenCalledWith({
            level: LogLevel.INFO,
            message: 'Test log message',
            meta: { key: 'value' }
        });
    });
});

describe('Logging API Edge Cases & Error Flows', () => {
    let client: LoggingClient;
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        client = new LoggingClient();
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.clearAllMocks();
    });

    afterEach(() => {
        consoleErrorSpy.mockRestore();
    });

    it('triggers console.error if the Wails backend throws an error', async () => {
        const error = new Error('Backend unreachable');
        vi.mocked(Log).mockRejectedValueOnce(error);

        await client.info('Test message');

        expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to send log to backend', error);
    });

    it('triggers a remote log on global window error', () => {
        client.setupGlobalHandlers();

        const errorEvent = new ErrorEvent('error', {
            message: 'Test global error',
            error: { stack: 'Test stack trace' }
        });
        window.dispatchEvent(errorEvent);

        expect(Log).toHaveBeenCalledWith({
            level: LogLevel.ERROR,
            message: 'Unhandled UI Exception',
            meta: {
                message: 'Test global error',
                stack: 'Test stack trace'
            }
        });
    });

    it('triggers a remote log on unhandled promise rejection', () => {
        const rejectionEvent = new PromiseRejectionEvent('unhandledrejection', {
            promise: Promise.resolve(),
            reason: 'Test reason'
        });
        window.dispatchEvent(rejectionEvent);

        expect(Log).toHaveBeenCalledWith({
            level: LogLevel.ERROR,
            message: 'Unhandled Promise Rejection',
            meta: {
                reason: {
                    message: 'Test reason'
                }
            }
        });
    });

    it('sends an invalid/unknown LogLevel string without throwing', async () => {
        // We cast 'unknown_level' to LogLevel to test the edge case
        await expect(client.remoteLog('unknown_level' as LogLevel, 'Test unknown level')).resolves.not.toThrow();

        expect(Log).toHaveBeenCalledWith({
            level: 'unknown_level',
            message: 'Test unknown level',
            meta: undefined
        });
    });
});
