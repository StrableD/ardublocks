/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as LoggingService from '../../src/bindings/ardublocks/packages/logging/backend/loggingservice';

vi.mock('../../src/bindings/ardublocks/packages/logging/backend/loggingservice', () => ({
    Log: vi.fn().mockResolvedValue(undefined)
}));

import { FrontendError, type FrontendErrorCode } from '../../src/frontend/errors';
import { LoggingClient } from '../../src/frontend/LoggingClient';
import { LoggingRuntime } from '../../src/frontend/LoggingRuntime';

describe('LoggingRuntime Unit Tests', () => {
    let runtime: LoggingRuntime;

    let cleanupHandlers: (() => void) | undefined;

    beforeEach(() => {
        vi.clearAllMocks();
        runtime = new LoggingRuntime();
    });

    afterEach(() => {
        cleanupHandlers?.();
        cleanupHandlers = undefined;
        delete (window as unknown as { __ARDUBLOCKS_ENV__?: Record<string, string> }).__ARDUBLOCKS_ENV__;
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

    it('instantiates and verifies FrontendError class properties', () => {
        const err = new FrontendError('CUSTOM_ERR' as unknown as FrontendErrorCode, 'Something failed in frontend');
        expect(err).toBeInstanceOf(Error);
        expect(err.name).toBe('FrontendError');
        expect(err.code).toBe('CUSTOM_ERR');
        expect(err.message).toBe('Something failed in frontend');
    });

    it('LoggingClient serializes complex metadata including nested errors with cause and arrays', async () => {
        const client = new LoggingClient();
        const rootCause = new Error('Database timeout');
        const nestedError = new Error('Query failed', { cause: rootCause });

        await client.error('Failure with cause', {
            err: nestedError,
            tags: ['db', 'io'],
            details: { attempts: 3, raw: 42 }
        });

        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Failure with cause',
                meta: expect.objectContaining({
                    err: expect.objectContaining({
                        message: 'Query failed',
                        cause: expect.objectContaining({ message: 'Database timeout' })
                    }),
                    tags: ['db', 'io'],
                    details: { attempts: 3, raw: 42 }
                })
            })
        );
    });

    it('LoggingClient handles unhandledrejection with Error, object, and primitive types', () => {
        const client = new LoggingClient();
        cleanupHandlers = client.setupGlobalHandlers();

        // 1. Error instance
        const errorReason = new Error('Promise error');
        window.dispatchEvent(
            new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.resolve(),
                reason: errorReason
            })
        );

        // 2. Object literal reason
        window.dispatchEvent(
            new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.resolve(),
                reason: { code: 500, detail: 'Internal Server Error' }
            })
        );

        // 3. Primitive number reason
        window.dispatchEvent(
            new PromiseRejectionEvent('unhandledrejection', {
                promise: Promise.resolve(),
                reason: 404
            })
        );

        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Unhandled Promise Rejection',
                meta: expect.objectContaining({
                    reason: expect.objectContaining({ message: 'Promise error' })
                })
            })
        );
        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Unhandled Promise Rejection',
                meta: { reason: { code: 500, detail: 'Internal Server Error' } }
            })
        );
        expect(LoggingService.Log).toHaveBeenCalledWith(
            expect.objectContaining({
                message: 'Unhandled Promise Rejection',
                meta: { reason: { message: '404' } }
            })
        );
    });

    it('LoggingClient prints dev console output when in development mode', async () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        (window as unknown as { __ARDUBLOCKS_ENV__?: Record<string, string> }).__ARDUBLOCKS_ENV__ = { NODE_ENV: 'development' };

        const client = new LoggingClient();
        await client.error('Remote dev error message', { flag: true });

        expect(consoleErrorSpy).toHaveBeenCalledWith('[Remote] Remote dev error message', { flag: true });
        consoleErrorSpy.mockRestore();
    });
});
