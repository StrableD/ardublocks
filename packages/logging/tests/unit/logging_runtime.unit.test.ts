/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as LoggingService from '../../src/bindings/ardublocks/packages/logging/backend/loggingservice';

vi.mock('../../src/bindings/ardublocks/packages/logging/backend/loggingservice', () => ({
    Log: vi.fn().mockResolvedValue(undefined)
}));

import { LoggingRuntime } from '../../src/frontend/LoggingRuntime';

describe('LoggingRuntime Unit Tests', () => {
    let runtime: LoggingRuntime;

    beforeEach(() => {
        vi.clearAllMocks();
        runtime = new LoggingRuntime();
    });

    it('logs info, warn, error, and debug messages', () => {
        runtime.info('Info level message', { a: 1 });
        runtime.warn('Warn level message', { b: 2 });
        runtime.error('Error level message', { c: 3 });
        runtime.debug('Debug level message', { d: 4 });

        expect(LoggingService.Log).toHaveBeenCalledTimes(4);
    });

    it('buffers logs when client is not yet instantiated and flushes upon initialization', async () => {
        const customRuntime = new LoggingRuntime();
        const testRuntime = customRuntime as unknown as { client?: unknown; isInitializing?: boolean; buffer?: unknown[] };
        testRuntime.client = undefined;
        testRuntime.isInitializing = false;

        customRuntime.info('Pre-init log 1');
        customRuntime.warn('Pre-init log 2');

        expect(testRuntime.buffer).toHaveLength(2);

        // Re-initialize to flush buffer
        await customRuntime.init({});

        expect(testRuntime.buffer).toHaveLength(0);
        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Pre-init log 1'
            })
        );
        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Pre-init log 2'
            })
        );
    });

    it('logs to console when in development mode', () => {
        const consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
        (window as unknown as { __ARDUBLOCKS_ENV__?: Record<string, string> }).__ARDUBLOCKS_ENV__ = { NODE_ENV: 'development' };

        runtime.info('Dev mode message');

        expect(consoleInfoSpy).toHaveBeenCalledWith('[Logging] Dev mode message', undefined);
        consoleInfoSpy.mockRestore();
    });
});
