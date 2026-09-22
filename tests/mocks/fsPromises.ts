type ReadFileFn = (path: string, enc?: string) => Promise<string>;

export const mockReadFile = vi.fn<ReturnType<ReadFileFn>, Parameters<ReadFileFn>>();

mockReadFile.mockImplementation(async (path: string): Promise<string> => {
    throw new Error(`unmocked readFile: ${path}`);
});

vi.mock('fs/promises', async () => {
    const original = (await vi.importActual('fs/promises')) as typeof import('fs/promises');
    return {
        ...original,
        readFile: (path: string, enc?: string) => mockReadFile(path, enc)
    };
});
