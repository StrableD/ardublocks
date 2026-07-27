import { resolve } from 'path';

export const mockEsbuildBuild = vi.fn();

export const validExtensionBundlePath = resolve(__dirname, 'bundles', 'valid-extension.cjs');
export const invalidExtensionBundlePath = resolve(__dirname, 'bundles', 'invalid-extension.cjs');

vi.mock('esbuild', () => {
    return {
        build: mockEsbuildBuild
    };
});
