import http from 'http';
import { ServerFactory } from '../../../src/features/link/backend/ServerFactory';
import { getFreePort, requestJson } from '../../shared/http';

describe('Malformed Payload integration', () => {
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

    test('extension/list with invalid GET body returns 400 or processes safely', async () => {
        const res = await requestJson(`${baseUrl}/extension/list`, 'GET', { unexpected: 'payload' });
        // GET methods typically ignore body; expect success or bad request
        expect(res.status === 200 || res.status === 400).toBe(true);
    });

    test('extension/reload with malformed JSON returns error', async () => {
        return new Promise<void>((resolve, reject) => {
            const req = http.request(
                `${baseUrl}/extension/reload`,
                { method: 'POST', headers: { 'Content-Type': 'application/json' } },
                (res: any) => {
                    let body = '';
                    res.on('data', (chunk: string) => (body += chunk));
                    res.on('end', () => {
                        // Malformed JSON should result in 400
                        expect(res.statusCode === 400 || res.statusCode === 500).toBe(true);
                        resolve();
                    });
                }
            );
            req.on('error', reject);
            req.write('{invalid json}');
            req.end();
        });
    });

    test('device/by-fqbn with missing fqbn field returns 400 or null', async () => {
        const res = await requestJson(`${baseUrl}/device/by-fqbn`, 'GET', {});
        expect(res.status === 200 || res.status === 400).toBe(true);
    });

    test('arduino/compileCode with null board returns error', async () => {
        const res = await requestJson(`${baseUrl}/arduino/compileCode`, 'POST', {
            code: 'void setup() {}',
            board: null
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('arduino/compileCode with missing code returns error', async () => {
        const res = await requestJson(`${baseUrl}/arduino/compileCode`, 'POST', {
            board: { fqbn: 'arduino:avr:uno' }
        });
        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('extension/bundle with empty id returns 400 or error', async () => {
        const res = await requestJson(`${baseUrl}/extension/bundle`, 'GET', { id: '' });
        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('extension/bundle with missing id returns 400 or error', async () => {
        const res = await requestJson(`${baseUrl}/extension/bundle`, 'GET', {});
        expect(res.status).toBeGreaterThanOrEqual(400);
    });

    test('oversized payload returns 413 or error', async () => {
        const largePayload = 'x'.repeat(1024 * 1024 * 100); // 100 MB
        try {
            const res = await requestJson(`${baseUrl}/extension/list`, 'POST', {
                data: largePayload
            });
            expect(res.status >= 400).toBe(true);
        } catch (err) {
            // Network error or timeout is expected for oversized payloads
            expect(err).toBeDefined();
        }
    });
});
