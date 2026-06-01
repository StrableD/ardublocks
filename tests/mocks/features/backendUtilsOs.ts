import { resolve } from 'path';

export const mockedExists = jest.fn().mockImplementation(async (path: string) => {
            if (path.includes('builtin') || path.includes('first-party') || path.includes('.ardublocks')) {
                return true;
            }
            if (path.includes('no-manifest') && !path.includes('manifest.json')) {
                return true;
            }
            return false;
        })

jest.mock('@src/features/backendUtils', () => {
    const actual = jest.requireActual<typeof import('@src/features/backendUtils')>('@src/features/backendUtils');
    return {
        ...actual,
        exists: mockedExists,
        walkFolder: jest.fn().mockImplementation(async function* (root: string, fileName: string) {
            if (root.includes('builtin')) {
                yield resolve(root, 'test-extension-1');
            } else if (root.includes('first-party')) {
                yield resolve(root, 'test-extension-2');
            } else if (root.includes('.ardublocks')) {
                yield resolve(root, 'test-extension-3');
            } else {
                if (mockedExists(resolve(root, fileName))) {
                    yield resolve(root, fileName);
                }
            }
        })
    }
});