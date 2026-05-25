import { Method } from '../../../src/features/link/types';
import { HttpClient } from '../../../src/features/link/frontend/HttpClient';

describe('HttpClient', () => {
    const originalFetch = globalThis.fetch;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        globalThis.fetch = originalFetch;
    });

    test('returns undefined for empty no-content responses', async () => {
        const fetchMock = jest.fn().mockResolvedValue({
            ok: true,
            status: 204,
            text: jest.fn().mockResolvedValue('')
        });

        globalThis.fetch = fetchMock as typeof fetch;

        const client = new HttpClient('http://localhost:3001/api');

        await expect(
            client.request({
                prefix: 'arduino',
                route: 'init',
                method: Method.POST,
                body: { serialPort: '/dev/ttyUSB0', baudRate: 115200 }
            } as any)
        ).resolves.toBeUndefined();
    });

    test('parses json bodies when present', async () => {
        const fetchMock = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            text: jest.fn().mockResolvedValue('["arduino:avr:uno"]')
        });

        globalThis.fetch = fetchMock as typeof fetch;

        const client = new HttpClient('http://localhost:3001/api');

        await expect(
            client.request({
                prefix: 'device',
                route: 'list',
                method: Method.GET
            } as any)
        ).resolves.toEqual(['arduino:avr:uno']);
    });
});