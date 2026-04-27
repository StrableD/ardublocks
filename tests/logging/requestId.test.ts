import test from 'node:test';
import assert from 'node:assert/strict';

import { HttpBackendServer } from '../../src/platform/backend/server/HttpBackendServer';
import { IpcBackendServer } from '../../src/platform/backend/server/IpcBackendServer';
import { createServer } from 'node:net';

async function getAvailablePort(): Promise<number> {
    return await new Promise((resolve, reject) => {
        const server = createServer();
        server.listen(0, () => {
            const address = server.address();
            if (address && typeof address === 'object') {
                const port = address.port;
                server.close(() => resolve(port));
            } else {
                server.close(() => reject(new Error('Failed to obtain an available port')));
            }
        });
        server.on('error', (error) => {
            server.close(() => reject(error));
        });
    });
}

test('HTTP error response includes requestId for failed compile', async () => {
    const port = await getAvailablePort();
    const server = new HttpBackendServer(port);
    await server.start();

    try {
        const response = await fetch(`http://localhost:${port}/api/compile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: 'void setup(){} void loop(){}', board: { fqbn: 'invalid:fqbn' } }),
        });

        assert.equal(response.status, 500);
        const payload = (await response.json()) as {
            success: boolean;
            error?: string;
            requestId?: string;
            operation?: string;
        };

        assert.equal(payload.success, false);
        assert.equal(payload.operation, 'compile');
        assert.ok(payload.requestId, 'Expected requestId in HTTP error response');
    } finally {
        await server.stop();
    }
});

test('IPC error response includes requestId for failed operation', () => {
    // Avoid constructor side-effects (ipc registration / daemon setup) and exercise the response path directly.
    const server = Object.create(IpcBackendServer.prototype) as IpcBackendServer;
    const response = (server as unknown as {
        errorResponse: (requestId: string, operation: string, error: unknown) => {
            success: boolean;
            error?: string;
            requestId?: string;
            operation?: string;
        };
    }).errorResponse('req-test-123', 'compile', new Error('compile failed'));

    assert.equal(response.success, false);
    assert.equal(response.operation, 'compile');
    assert.equal(response.requestId, 'req-test-123');
    assert.equal(response.error, 'compile failed');
});
