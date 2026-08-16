export const mockArduinoClient = {
    init: vi.fn().mockResolvedValue(undefined),
    isReady: vi.fn().mockResolvedValue(true),
    getVersion: vi.fn().mockResolvedValue('1.2.3'),
    listBoards: vi.fn().mockResolvedValue([
        {
            port: '/dev/ttyACM0',
            hardware_id: 'usb-uno',
            protocol: 'serial',
            properties: { board: 'uno' },
            matching: [{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]
        }
    ]),
    installPlatform: vi.fn().mockResolvedValue(undefined),
    listInstalledBoards: vi.fn().mockResolvedValue([]),
    compileCode: vi.fn().mockResolvedValue('/tmp/sketch.ino'),
    uploadCode: vi.fn().mockResolvedValue(undefined),
    openSerial: vi.fn().mockResolvedValue(undefined),
    closeSerial: vi.fn().mockResolvedValue(undefined),
    sendSerial: vi.fn().mockResolvedValue(undefined),
    updateBaudRate: vi.fn().mockResolvedValue(undefined),
    isSerialOpen: vi.fn().mockResolvedValue(false),
    cleanup: vi.fn().mockResolvedValue(undefined)
};

export const mockExtensionCatalog = {
    listExtensions: vi.fn().mockResolvedValue([
        {
            origin: 'builtin',
            rootPath: '/virtual/extensions/logic',
            manifestPath: '/virtual/extensions/logic/manifest.json',
            manifest: { id: 'logic', name: 'Logic' }
        }
    ]),
    reloadExtensions: vi.fn().mockResolvedValue(undefined)
};

export const mockReadFile = vi.fn();
export const mockEsbuildBuild = vi.fn();

export function resetLinkApiMocks(): void {
    vi.clearAllMocks();

    mockReadFile.mockReset();
    mockEsbuildBuild.mockReset();

    mockReadFile.mockImplementation((filePath: string) => {
        if (filePath.endsWith('/dist/backend/extensions/builtin/logic/index.js')) {
            return Promise.reject(new Error('bundle missing'));
        }
        if (filePath.endsWith('/virtual/extensions/logic/index.ts')) {
            return Promise.resolve('export const logic = true;');
        }
        return Promise.reject(new Error(`missing file: ${filePath}`));
    });

    mockEsbuildBuild.mockResolvedValue({
        outputFiles: [
            {
                text: 'window.__ardublocksLoadedExtension = { logic: true };'
            }
        ]
    });
}
