import '@tests/mocks/features/backendUtilsOs'
import { ExtensionDiscoveryService } from '@/features/extensions/backend/discovery';
import { join } from 'path';

const { getBuiltinRoots, getFirstPartyRoots, getThirdPartyRoots } = jest.requireActual<typeof import('@src/features/backendUtils')>('@src/features/backendUtils');

describe('extension discovery', () => {
    it('discovers extensions from the catalog', () => {
        const discovery = new ExtensionDiscoveryService();
        const discovered = discovery.discoverAll();
        expect(discovered).resolves.toEqual([
            {
                origin: 'builtin',
                rootPath: join(getBuiltinRoots('extensions')[0], 'test-extension-1'),
                manifestPath: join(getBuiltinRoots('extensions')[0], 'test-extension-1', 'manifest.json')
            },
            {
                origin: 'first-party',
                rootPath: join(getFirstPartyRoots('extensions')[0], 'test-extension-2'),
                manifestPath: join(getFirstPartyRoots('extensions')[0], 'test-extension-2', 'manifest.json')
            },
            {
                origin: 'third-party',
                rootPath: join(getThirdPartyRoots('extensions')[0], 'test-extension-3'),
                manifestPath: join(getThirdPartyRoots('extensions')[0], 'test-extension-3', 'manifest.json')
            }
        ]);
    });
    it('skips non-existing directories', () => {
        process.env.ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR = join(__dirname, 'non-existing');
        const discovery = new ExtensionDiscoveryService();
        const discovered = discovery.discoverAll();
        expect(discovered).resolves.not.toContain(expect.objectContaining({
            rootPath: expect.stringContaining('non-existing')
        }));
    });
    it('skips directories without manifest.json', async () => {
        process.env.ARDUBLOCKS_THIRD_PARTY_EXTENSIONS_DIR = join(__dirname, 'no-manifest');
        const discovery = new ExtensionDiscoveryService();
        const { mockedExists } = await import('@tests/mocks/features/backendUtilsOs');
        const discovered = await discovery.discoverAll();
        expect(discovered).not.toContain(
            expect.objectContaining({
                rootPath: expect.stringContaining('no-manifest')
            })
        );
        expect(mockedExists).toHaveBeenCalledWith(expect.stringContaining('no-manifest/manifest.json'));
    })
})