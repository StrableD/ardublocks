import http from 'http';
import net from 'net';

export async function getFreePort(): Promise<number> {
    return new Promise((resolve, reject) => {
        const probe = net.createServer();
        probe.once('error', reject);
        probe.listen(0, '127.0.0.1', () => {
            const address = probe.address();
            const port = typeof address === 'object' && address ? address.port : null;
            probe.close(() => {
                if (port === null) return reject(new Error('No free port'));
                resolve(port);
            });
        });
    });
}

export function requestJson(
    url: string,
    method: 'GET' | 'POST' = 'GET',
    payload?: unknown
): Promise<{ status: number; body: string }> {
    return new Promise((resolve, reject) => {
        const data = payload ? JSON.stringify(payload) : undefined;
        const headers: Record<string, string> = {};
        if (data) {
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(data).toString();
        }

        const req = http.request(url, { method, headers }, res => {
            let body = '';
            res.on('data', chunk => (body += chunk));
            res.on('end', () => resolve({ status: res.statusCode || 0, body }));
        });
        req.on('error', reject);
        if (data) req.write(data);
        req.end();
    });
}
