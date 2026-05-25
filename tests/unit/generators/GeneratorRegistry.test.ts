import { GeneratorRegistry } from '@/features/extensions/generators/GeneratorRegistry';

describe('GeneratorRegistry', () => {
    let registry: GeneratorRegistry;

    beforeEach(() => {
        registry = GeneratorRegistry.getInstance();
        registry.clear();
    });

    it('registers and replaces language adapters', () => {
        const adapter = {
            clearBlockHandlers: jest.fn(),
            registerBlockHandlers: jest.fn()
        };

        registry.registerLanguage('arduino', adapter);

        expect(registry.hasLanguage('arduino')).toBe(true);

        registry.replaceHandlers('arduino', { sample: jest.fn() });

        expect(adapter.clearBlockHandlers).toHaveBeenCalledTimes(1);
        expect(adapter.registerBlockHandlers).toHaveBeenCalledWith({ sample: expect.any(Function) });
    });

    it('throws when replacing handlers for an unknown language', () => {
        expect(() => registry.replaceHandlers('missing', {})).toThrow('No base generator registered for language: missing');
    });

    it('clears all registered languages', () => {
        registry.registerLanguage('arduino', {
            clearBlockHandlers: jest.fn(),
            registerBlockHandlers: jest.fn()
        });

        registry.clear();

        expect(registry.hasLanguage('arduino')).toBe(false);
    });
});