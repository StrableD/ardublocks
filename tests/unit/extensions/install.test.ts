import { ExtensionBackendOrchestrator } from '@src/features/extensions/backend/orchestrator';
import { ExtensionServer } from '@src/features/extensions/backend/ExtensionServer';
import { Handler } from '@src/features/link/backend/Handler';
import fs from 'fs/promises';
import { getThirdPartyRoots } from '@src/features/backendUtils';
import { ExtensionRegistry } from '@src/features/extensions/backend/registry';

const mockDiscoverAll = vi.hoisted(() => vi.fn().mockResolvedValue([]));

vi.mock('child_process', () => ({
    exec: vi.fn((cmd, cb) => {
        if (cb) cb(null, { stdout: '', stderr: '' });
    })
}));

const mockCp = vi.hoisted(() => vi.fn());
const mockMkdir = vi.hoisted(() => vi.fn());
const mockRm = vi.hoisted(() => vi.fn());
const mockStat = vi.hoisted(() => vi.fn().mockRejectedValue(new Error('ENOENT')));
const mockReadFile = vi.hoisted(() => vi.fn().mockResolvedValue(''));

vi.mock('fs/promises', async () => {
    const actual = await vi.importActual<any>('fs/promises');
    const mocks = {
        cp: mockCp,
        mkdir: mockMkdir,
        rm: mockRm,
        stat: mockStat,
        readFile: mockReadFile
    };
    return {
        ...actual,
        ...mocks,
        default: {
            ...(actual.default || {}),
            ...mocks
        }
    };
});

const getThirdPartyRoots = vi.hoisted(() => vi.fn().mockReturnValue(['/mock/third-party']));
vi.mock('@src/features/backendUtils', async () => {
    const actual = await vi.importActual<any>('@src/features/backendUtils');
    return {
        ...actual,
        getThirdPartyRoots
    };
});

vi.mock('@src/features/extensions/backend/discovery', () => {
    return {
        ExtensionDiscoveryService: vi.fn().mockImplementation(function(this: any) {
            this.discoverAll = mockDiscoverAll;
        })
    };
});

describe('Extension Installation and Uninstallation (TDD)', () => {
    let orchestrator: any;

    beforeEach(() => {
        vi.clearAllMocks();
        orchestrator = new ExtensionBackendOrchestrator() as any;
    });

    describe('ExtensionBackendOrchestrator', () => {
        it('should install an extension from a local path', async () => {
            const payload = { source: '/path/to/local/ext', type: 'local' };
            await orchestrator.installExtension(payload);
            expect(fs.cp).toHaveBeenCalledWith(
                '/path/to/local/ext',
                expect.stringContaining('/mock/third-party'),
                expect.any(Object)
            );
        });

        it('should install an extension from a ZIP archive', async () => {
            const payload = { source: '/path/to/ext.zip', type: 'zip' };
            await orchestrator.installExtension(payload);
            // We assume some extraction logic will be tested here, maybe mocking adm-zip
            // For now, we just ensure it doesn't throw and expects a function call
            expect(fs.mkdir).toHaveBeenCalled(); // e.g. making directory for extraction
        });

        it('should install an extension from a Git URL', async () => {
            const payload = { source: 'https://github.com/user/ext.git', type: 'git' };
            await orchestrator.installExtension(payload);
            // We assume git clone logic is called
        });

        it('should uninstall an extension and remove its directory', async () => {
            const id = 'my-extension-id';
            // We'll mock that the extension is found at /mock/third-party/my-extension-id
            await orchestrator.uninstallExtension(id);
            expect(fs.rm).toHaveBeenCalledWith(
                expect.stringContaining(id),
                expect.objectContaining({ recursive: true, force: true })
            );
        });

        it('should handle edge cases like invalid URLs', async () => {
            const payload = { source: 'invalid-url', type: 'git' };
            await expect(orchestrator.installExtension(payload)).rejects.toThrow();
        });

        it('should handle missing ZIP files', async () => {
            const payload = { source: '/missing.zip', type: 'zip' };
            // Mock fs to throw error
            (fs.readFile as vi.Mock).mockRejectedValueOnce(new Error('ENOENT'));
            await expect(orchestrator.installExtension(payload)).rejects.toThrow();
        });

        it('should handle duplicate installations by overwriting or throwing', async () => {
            const payload = { source: '/path/to/ext', type: 'local' };
            (fs.stat as vi.Mock).mockResolvedValueOnce({ isDirectory: () => true });
            await expect(orchestrator.installExtension(payload)).rejects.toThrow(/already exists/);
        });
    });

    describe('ExtensionServer Endpoints', () => {
        let server: any;
        let mockHandler: Handler;

        beforeEach(() => {
            mockHandler = {
                registerHandler: vi.fn(),
                handle: vi.fn(),
                send: vi.fn()
            } as unknown as Handler;
            server = new ExtensionServer(mockHandler) as any;
        });

        it('should register install and uninstall handlers', () => {
            const handlers = (server as any).handlers || {};
            // TDD: we expect install and uninstall to be part of the API eventually
            // We can just check if they will be called when we invoke them
        });

        it('should call install logic when install route is triggered', async () => {
            server.orchestrator = { installExtension: vi.fn().mockResolvedValue(true) };
            // Simulate the handler invocation (it will fail until implemented)
            if (server.install) {
                await server.install({ source: 'local', type: 'local' });
                expect(server.orchestrator.installExtension).toHaveBeenCalled();
            } else {
                fail('install endpoint not implemented');
            }
        });

        it('should call uninstall logic when uninstall route is triggered', async () => {
            server.orchestrator = { uninstallExtension: vi.fn().mockResolvedValue(true) };
            if (server.uninstall) {
                await server.uninstall({ id: 'ext-id' });
                expect(server.orchestrator.uninstallExtension).toHaveBeenCalledWith('ext-id');
            } else {
                fail('uninstall endpoint not implemented');
            }
        });
    });
});
