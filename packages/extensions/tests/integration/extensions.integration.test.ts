import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ExtensionClient } from '../../src/frontend/ExtensionClient.js';
import * as ExtensionService from '../../src/bindings/ardublocks/packages/extensions/backend/extensionservice.js';

vi.mock('../../src/bindings/ardublocks/packages/extensions/backend/extensionservice.js', () => {
    return {
        List: vi.fn(),
        Reload: vi.fn()
    };
});

describe('ExtensionClient Integration', () => {
    let client: ExtensionClient;

    beforeEach(() => {
        vi.clearAllMocks();
        client = new ExtensionClient({} as any, { runtime: 'electron' });
    });

    it('should list extensions', async () => {
        vi.mocked(ExtensionService.List).mockResolvedValue([{ origin: 'builtin', manifest: { id: 'test' } } as any]);
        const res = await client.list();
        expect(res).toEqual([{ origin: 'builtin', manifest: { id: 'test' } }]);
        expect(ExtensionService.List).toHaveBeenCalled();
    });

    it('should reload extensions', async () => {
        vi.mocked(ExtensionService.Reload).mockResolvedValue(undefined);
        await client.reload();
        expect(ExtensionService.Reload).toHaveBeenCalled();
    });

    it('should throw on bundle', () => {
        expect(() => client.bundle('test')).toThrow('bundle() is not supported in electron runtime');
    });
});
