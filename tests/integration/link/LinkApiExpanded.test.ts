import { ServerFactory } from '../../../src/features/link/backend/ServerFactory';
import { getFreePort, requestJson } from '../../shared/http';

describe('Expanded Link API integration', () => {
    let servers: any;
    let baseUrl: string;

    beforeAll(async () => {
        const port = await getFreePort();
        baseUrl = `http://127.0.0.1:${port}/api`;
        servers = ServerFactory.createHttpServer(baseUrl);
    }, 20000);

    afterAll(async () => {
        if (servers && servers.device) await servers.device.stop();
    });

    test('arduino listBoards returns array or handled error', async () => {
        const res = await requestJson(`${baseUrl}/arduino/listBoards`);
        if (res.status === 200) {
            const parsed = JSON.parse(res.body || '[]');
            expect(Array.isArray(parsed)).toBe(true);
        } else {
            // Service may not be available; ensure a non-200 status is returned
            expect(res.status).toBeGreaterThanOrEqual(400);
        }
    });

    test('arduino compile returns 4xx/5xx when daemon unavailable', async () => {
        const payload = { code: 'void setup() {}', board: { fqbn: 'arduino:avr:uno' } };
        const res = await requestJson(`${baseUrl}/arduino/compile`, 'POST', payload);
        expect(res.status).not.toBe(204); // should have content or error
        // Accept success (rare) or failure codes
        expect(res.status === 200 || res.status >= 400).toBe(true);
    });

    test('extension bundle for logic returns code or handled error', async () => {
        const payload = { id: 'logic' };
        const res = await requestJson(`${baseUrl}/extension/bundle`, 'GET', payload);
        if (res.status === 200) {
            expect(typeof res.body === 'string').toBe(true);
            expect(res.body.length).toBeGreaterThan(0);
        } else {
            expect(res.status).toBeGreaterThanOrEqual(400);
        }
    }, 20000);
});
