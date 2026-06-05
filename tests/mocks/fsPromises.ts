type ReadFileFn = (path: string, enc?: string) => Promise<string>;

export const mockReadFile = jest.fn<ReturnType<ReadFileFn>, Parameters<ReadFileFn>>();

mockReadFile.mockImplementation(async (path: string): Promise<string> => {
    throw new Error(`unmocked readFile: ${path}`);
});

jest.mock('fs/promises', () => ({
    readFile: (path: string, enc?: string) => mockReadFile(path, enc)
}));
