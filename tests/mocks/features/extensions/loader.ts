import { resolve } from 'path';

export const mockEsbuildBuild = jest.fn();

export const validExtensionBundlePath = resolve(__dirname, 'bundles', 'valid-extension.cjs');
export const invalidExtensionBundlePath = resolve(__dirname, 'bundles', 'invalid-extension.cjs');

jest.mock('esbuild', () => {
    return {
        build: mockEsbuildBuild
    };
});