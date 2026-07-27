import { resolve } from 'path';

const mockedExists = vi.hoisted(() => vi.fn().mockImplementation(async (path: string) => {
    if (path.includes('builtin') || path.includes('first-party') || path.includes('.ardublocks')) {
        return true;
    }
    if (path.includes('no-manifest') && !path.includes('manifest.json')) {
        return true;
    }
    return false;
}));
export { mockedExists };

const getRootFolder = vi.hoisted(() => vi.fn());
const isDevelopment = vi.hoisted(() => vi.fn());
const getTempFolder = vi.hoisted(() => vi.fn());
const getTempFile = vi.hoisted(() => vi.fn());
const getUserDataFolder = vi.hoisted(() => vi.fn());
const getUserExtensionsFolder = vi.hoisted(() => vi.fn());
const getExtensionsConfig = vi.hoisted(() => vi.fn());
const getUserBinFolder = vi.hoisted(() => vi.fn());

vi.mock('@src/features/backendUtils', async () => {
    const actual = await vi.importActual<any>('@src/features/backendUtils');
    return {
        ...actual,
        exists: mockedExists,
        walkFolder: vi.fn().mockImplementation(async function* (root: string, fileName: string) {
            if (root.includes('builtin')) {
                yield resolve(root, 'test-extension-1');
            } else if (root.includes('first-party')) {
                yield resolve(root, 'test-extension-2');
            } else if (root.includes('.ardublocks')) {
                yield resolve(root, 'test-extension-3');
            } else {
                if (await mockedExists(resolve(root, fileName))) {
                    yield resolve(root, fileName);
                }
            }
        })
    };
});
