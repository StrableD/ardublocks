export const mockArduinoClient = {
    init: jest.fn().mockResolvedValue(undefined),
    isReady: jest.fn().mockResolvedValue(true),
    getVersion: jest.fn().mockResolvedValue('1.2.3'),
    listBoards: jest.fn().mockResolvedValue([
        {
            port: '/dev/ttyACM0',
            hardware_id: 'usb-uno',
            protocol: 'serial',
            properties: { board: 'uno' },
            matching: [{ name: 'Arduino Uno', fqbn: 'arduino:avr:uno' }]
        }
    ]),
    installPlatform: jest.fn().mockResolvedValue(undefined),
    listInstalledBoards: jest.fn().mockResolvedValue([]),
    compileCode: jest.fn().mockResolvedValue('/tmp/sketch.ino'),
    uploadCode: jest.fn().mockResolvedValue(undefined),
    openSerial: jest.fn().mockResolvedValue(undefined),
    closeSerial: jest.fn().mockResolvedValue(undefined),
    sendSerial: jest.fn().mockResolvedValue(undefined),
    updateBaudRate: jest.fn().mockResolvedValue(undefined),
    isSerialOpen: jest.fn().mockResolvedValue(false),
    cleanup: jest.fn().mockResolvedValue(undefined)
};

export const mockExtensionCatalog = {
    listExtensions: jest.fn().mockResolvedValue([
        {
            origin: 'builtin',
            rootPath: '/virtual/extensions/logic',
            manifestPath: '/virtual/extensions/logic/manifest.json',
            manifest: { id: 'logic', name: 'Logic' }
        }
    ]),
    reloadExtensions: jest.fn().mockResolvedValue(undefined)
};

export const mockReadFile = jest.fn();
export const mockEsbuildBuild = jest.fn();

export function resetLinkApiMocks(): void {
    jest.clearAllMocks();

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
