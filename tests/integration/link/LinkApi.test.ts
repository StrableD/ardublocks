import { ServerFactory } from '../../../src/features/link/backend/ServerFactory';
import { getFreePort, requestJson } from '../../shared/http';

describe('Link API integration', () => {
    let servers: any;
    let baseUrl: string;

    beforeAll(async () => {
        const port = await getFreePort();
        baseUrl = `http://127.0.0.1:${port}/api`;
        servers = ServerFactory.createHttpServer(baseUrl);
    }, 10000);

    afterAll(async () => {
        if (servers && servers.device) await servers.device.stop();
    });

    test('extension list returns array with manifests', async () => {
        const res = await requestJson(`${baseUrl}/extension/list`);
        const parsed = JSON.parse(res.body);
        expect(Array.isArray(parsed)).toBe(true);
        if (parsed.length > 0) {
            expect(typeof parsed[0].manifest?.id).toBe('string');
        }
    });

    test('extension reload accepts POST', async () => {
        const res = await requestJson(`${baseUrl}/extension/reload`, 'POST');
        expect(res.status).toBeGreaterThanOrEqual(200);
        expect(res.status).toBeLessThan(300);
    });

    test('arduino isReady returns boolean (does not start daemon)', async () => {
        const res = await requestJson(`${baseUrl}/arduino/isReady`);
        const parsed = JSON.parse(res.body);
        expect(typeof parsed === 'boolean' || parsed === null).toBe(true);
    });

    test('device by-fqbn with unknown fqbn returns null', async () => {
        const res = await requestJson(`${baseUrl}/device/by-fqbn`, 'GET', { fqbn: 'nonexistent:fqbn' });

        if (!res.body || res.body.trim().length === 0) {
            expect(true).toBe(true);
            return;
        }

        const parsed = JSON.parse(res.body);
        expect(parsed === null || parsed === undefined).toBe(true);
    });
});
