import { ServerFactory } from '../../../src/features/link/backend/ServerFactory';
import { getFreePort, requestJson } from '../../shared/http';
import { mockArduinoClient, mockEsbuildBuild, mockExtensionCatalog, mockReadFile, resetLinkApiMocks } from '../../mocks/linkApi';

jest.mock('@/features/arduino-cli/backend/CliArduinoGrpcClient', () => ({
    __esModule: true,
    default: jest.fn(() => mockArduinoClient)
}));

jest.mock('@/features/extensions/backend/FileSystemExtensionCatalog', () => ({
    FileSystemExtensionCatalog: {
        getInstance: jest.fn(() => mockExtensionCatalog)
    }
}));

jest.mock('fs/promises', () => {
    const actual = jest.requireActual('fs/promises');
    return {
        ...actual,
        readFile: (...args: unknown[]) => mockReadFile(...args)
    };
});

jest.mock('esbuild', () => ({
    __esModule: true,
    build: (...args: unknown[]) => mockEsbuildBuild(...args)
}));



describe('Mocked Link API integration', () => {
    let servers: any;
    let baseUrl: string;

    beforeEach(() => {
        resetLinkApiMocks();
    });

    beforeAll(async () => {
        const port = await getFreePort();
        baseUrl = `http://127.0.0.1:${port}/api`;
        servers = ServerFactory.createHttpServer(baseUrl);
    }, 20000);

    afterAll(async () => {
        if (servers && servers.device) await servers.device.stop();
    });

    test('arduino listBoards returns mocked board data', async () => {
        const res = await requestJson(`${baseUrl}/arduino/listBoards`);
        expect(res.status).toBe(200);
        const parsed = JSON.parse(res.body);
        expect(parsed).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    port: '/dev/ttyACM0',
                    hardware_id: 'usb-uno'
                })
            ])
        );
    });

    test('arduino compileCode returns mocked sketch path', async () => {
        const payload = { code: 'void setup() {}', board: { fqbn: 'arduino:avr:uno' } };
        const res = await requestJson(`${baseUrl}/arduino/compileCode`, 'POST', payload);
        expect(res.status).toBe(200);
        expect(JSON.parse(res.body)).toBe('/tmp/sketch.ino');
        expect(mockArduinoClient.compileCode).toHaveBeenCalledWith('void setup() {}', { fqbn: 'arduino:avr:uno' });
    });

    test('arduino compileCode surfaces grpc failure', async () => {
        mockArduinoClient.compileCode.mockRejectedValueOnce(new Error('compile failed'));
        const payload = { code: 'void loop() {}', board: { fqbn: 'arduino:avr:uno' } };
        const res = await requestJson(`${baseUrl}/arduino/compileCode`, 'POST', payload);
        expect(res.status).toBe(500);
        expect(res.body).toContain('compile failed');
    });

    test('extension bundle uses esbuild fallback when prebuilt bundle is missing', async () => {
        const res = await requestJson(`${baseUrl}/extension/bundle`, 'GET', { id: 'logic' });
        expect(res.status).toBe(200);
        expect(res.body).toContain('window.__ardublocksLoadedExtension');
        expect(mockEsbuildBuild).toHaveBeenCalledWith(
            expect.objectContaining({
                entryPoints: ['/virtual/extensions/logic/index.ts'],
                bundle: true,
                platform: 'browser'
            })
        );
    });

    test('extension bundle returns 500 for unknown extension id', async () => {
        const res = await requestJson(`${baseUrl}/extension/bundle`, 'GET', { id: 'missing' });
        expect(res.status).toBe(500);
        expect(res.body).toContain('Extension not found: missing');
    });
});
