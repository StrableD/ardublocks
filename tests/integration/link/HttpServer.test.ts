import { ServerFactory } from '../../../src/features/link/backend/ServerFactory';
import { getFreePort, requestJson } from '../../shared/http';

describe('HttpServer integration', () => {
    test('device list endpoint returns JSON array', async () => {
        const port = await getFreePort();
        const baseUrl = `http://127.0.0.1:${port}/api`;
        const servers = await ServerFactory.createHttpServer(baseUrl);

        try {
            const res = await requestJson(`${baseUrl}/device/list`);
            const parsed = JSON.parse(res.body);
            expect(Array.isArray(parsed)).toBe(true);
        } finally {
            await servers.device.stop();
        }
    }, 10000);
});
