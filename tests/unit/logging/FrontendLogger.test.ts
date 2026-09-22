/**
 * @jest-environment jsdom
 */
vi.mock('@src/features/logging/frontend/LoggingClient');

import { LoggingClient } from '@/features/logging/frontend/LoggingClient';
const clientInfo = vi.fn().mockImplementation(async () => {
    setTimeout(() => {}, 400);
});
vi.mocked(LoggingClient).mockImplementation(function(this: any) {
    this.info = clientInfo;
    this.setupGlobalHandlers = vi.fn();
    return this;
} as unknown as typeof LoggingClient);
import { logger } from '@src/features/logging/frontend';

describe('Frontend Logger Unit Tests', () => {
    const originalEnv = window.__ARDUBLOCKS_ENV__?.NODE_ENV;

    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
        (logger as any).client = { info: clientInfo, setupGlobalHandlers: vi.fn() };
    });

    afterEach(() => {
        if (window.__ARDUBLOCKS_ENV__) {
            window.__ARDUBLOCKS_ENV__.NODE_ENV = originalEnv;
        }
        (logger as any).buffer = [];
        (logger as any).client = undefined;
    });

    it('should have all required logging levels', () => {
        const functions = Object.getOwnPropertyNames(Object.getPrototypeOf(logger));
        expect(functions).toContain('debug');
        expect(functions).toContain('info');
        expect(functions).toContain('warn');
        expect(functions).toContain('error');
    });
    it('should handle logging calls with and without metadata', () => {
        const infoSpy = vi.spyOn(logger, 'info');
        logger.info('Test');
        expect(infoSpy).toHaveBeenCalledWith('Test');
        logger.info('Test', { with: 'metadata' });
        expect(infoSpy).toHaveBeenCalledWith('Test', { with: 'metadata' });
    });
    it('should not throw when logging', () => {
        expect(() => logger.info('Test')).not.toThrow();
    });
    it('should also log to console in dev mode', async () => {
        window.__ARDUBLOCKS_ENV__ = { NODE_ENV: 'development' };
        const consoleSpy = vi.spyOn(console, 'info');
        logger.info('Test');
        expect(consoleSpy).toHaveBeenCalledWith('[Logging] Test', undefined);
        expect(clientInfo).toHaveBeenCalled();
    });
    it('should only log to backend in prod mode', () => {
        window.__ARDUBLOCKS_ENV__ = { NODE_ENV: 'production' };
        const consoleSpy = vi.spyOn(console, 'info');
        logger.info('Test');
        expect(consoleSpy).not.toHaveBeenCalled();
        expect(clientInfo).toHaveBeenCalled();
    });
    it('should buffer messages when client not ready (not completely initialized)', () => {
        window.__ARDUBLOCKS_ENV__ = { NODE_ENV: 'production' };
        (logger as unknown as { client: LoggingClient | undefined }).client = undefined;
        const bufferSpy = vi.spyOn((logger as unknown as { buffer: unknown[] }).buffer, 'push');
        logger.info('Buffered Test');
        expect(clientInfo).not.toHaveBeenCalled();
        expect((logger as unknown as { buffer: unknown[] }).buffer.length).toBe(1);
        expect(bufferSpy).toHaveBeenCalledWith({
            level: 'info',
            message: 'Buffered Test',
            meta: undefined,
            timestamp: expect.any(Number)
        });
    });
});
