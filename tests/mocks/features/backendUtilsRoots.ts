import { resolve } from 'path';

const getBuiltinRoots = vi.hoisted(() => vi.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'builtin')]));
const getFirstPartyRoots = vi.hoisted(() => vi.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'first-party')]));
const getThirdPartyRoots = vi.hoisted(() => vi.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'third-party')]));
const exists = vi.hoisted(() => vi.fn().mockResolvedValue(true));

vi.mock('@src/features/backendUtils', async () => {
    const actual = await vi.importActual<any>('@src/features/backendUtils');
    return {
        ...actual,
        getBuiltinRoots,
        getFirstPartyRoots,
        getThirdPartyRoots
    };
});
