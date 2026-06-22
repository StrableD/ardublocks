/**
 * @jest-environment jsdom
 */
jest.mock('@src/features/logging/frontend/LoggingClient');

import { LoggingClient } from '@/features/logging/frontend/LoggingClient';
const clientInfo = jest.fn().mockImplementation(async () => {
    setTimeout(() => {}, 400);
});
jest.mocked(LoggingClient).mockImplementation(_ => {
    return {
        info: clientInfo,
        setupGlobalHandlers: jest.fn()
    } as unknown as jest.MockedObject<LoggingClient>;
});
import { logger } from '@src/features/logging/frontend';

describe('Frontend Logger Unit Tests', () => {
    let originalEnv = window.__ARDUBLOCKS_ENV__?.NODE_ENV;

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
    });

    afterEach(() => {
        if (window.__ARDUBLOCKS_ENV__) {
            window.__ARDUBLOCKS_ENV__.NODE_ENV = originalEnv;
        }
    });

    it('should have all required logging levels', () => {
        const functions = Object.getOwnPropertyNames(Object.getPrototypeOf(logger));
        expect(functions).toContain('debug');
        expect(functions).toContain('info');
        expect(functions).toContain('warn');
        expect(functions).toContain('error');
    });
    it('should handle logging calls with and without metadata', () => {
        const infoSpy = jest.spyOn(logger, 'info');
        logger.info('Test');
        expect(infoSpy).toHaveBeenCalledWith('Test');
        logger.info('Test', { with: 'metadata' });
        expect(infoSpy).toHaveBeenCalledWith('Test', { with: 'metadata' });
    });
    it.todo('should not throw when logging');
    it('should also log to console in dev mode', async () => {
        window.__ARDUBLOCKS_ENV__ = { NODE_ENV: 'development' };
        const consoleSpy = jest.spyOn(console, 'info');
        logger.info('Test');
        expect(consoleSpy).toHaveBeenCalledWith('[Logging] Test', undefined);
        expect(clientInfo).toHaveBeenCalled();
    });
    it.todo('should only log to backend in prod mode');
    it.todo('should buffer messages when client not ready (not completely initialized)');
});
