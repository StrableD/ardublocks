import { logger } from '@/features/logging/backend';

describe('Backend Logger Unit Tests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should have all required logging levels', () => {
        expect(typeof logger.info).toBe('function');
        expect(typeof logger.error).toBe('function');
        expect(typeof logger.warn).toBe('function');
        expect(typeof logger.debug).toBe('function');
    });

    it('should handle logging calls with and without metadata', () => {
        const infoSpy = vi.spyOn(logger, 'info');
        const errorSpy = vi.spyOn(logger, 'error');

        // Test basic string logging
        logger.info('Test info message');
        expect(infoSpy).toHaveBeenCalledWith('Test info message');

        // Test logging with metadata object
        const metadata = { traceId: '123', userId: 'test-user' };
        logger.error('Test error message', metadata);
        expect(errorSpy).toHaveBeenCalledWith('Test error message', metadata);
    });

    it('should not throw when logging complex circular objects', () => {
        const circular: unknown = { name: 'circular' };
        circular.self = circular;
        expect(() => logger.warn('Circular object test', { circular })).not.toThrow();
    });
});
