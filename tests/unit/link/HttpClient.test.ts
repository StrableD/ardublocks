import { HttpClient } from '@src/features/link/frontend/HttpClient';
import { Method } from '@src/features/link/types';

describe('HttpClient', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        globalThis.fetch = originalFetch;
    });

    test('returns undefined for empty no-content responses', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            status: 204,
            json: vi.fn().mockResolvedValue({}),
        });

        globalThis.fetch = fetchMock as typeof fetch;

        const client = new HttpClient('http://localhost:3001/api');

        await expect(
            client.request({
                prefix: 'arduino',
                route: 'init',
                method: Method.POST,
                body: { serialPort: '/dev/ttyUSB0', baudRate: 115200 }
            })
        ).resolves.toBeUndefined();
    });

    test('parses json bodies when present', async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            json: vi.fn().mockResolvedValue(['arduino:avr:uno']),
        });

        globalThis.fetch = fetchMock as typeof fetch;

        const client = new HttpClient('http://localhost:3001/api');

        await expect(
            client.request({
                prefix: 'device',
                route: 'list',
                method: Method.GET
            })
        ).resolves.toEqual(['arduino:avr:uno']);
    });
});
