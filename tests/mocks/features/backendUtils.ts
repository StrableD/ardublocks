import { resolve } from 'path';

jest.mock('@src/features/backendUtils', () => {
    const actual = jest.requireActual<typeof import('@src/features/backendUtils')>('@src/features/backendUtils');
    return {
        ...actual,
        getBuiltinRoots: jest.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'builtin')]),
        getFirstPartyRoots: jest.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'first-party')]),
        getThirdPartyRoots: jest.fn().mockImplementation((featureName: string) => [resolve(__dirname, featureName, 'third-party')])
    };
});
