import test from 'node:test';
import assert from 'node:assert/strict';

import { HttpBackendServer } from '../../src/backend/server/HttpBackendServer';
import { IpcBackendServer } from '../../src/backend/server/IpcBackendServer';

const TEST_PORT = 39111;

test('HTTP error response includes requestId for failed compile', async () => {
    const server = new HttpBackendServer(TEST_PORT);
    await server.start();

    try {
        const response = await fetch(`http://localhost:${TEST_PORT}/api/compile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: 'void setup(){} void loop(){}', board: { fqbn: 'arduino:avr:uno' } }),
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
