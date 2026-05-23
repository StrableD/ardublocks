import { DeviceServer } from '../../../src/features/devices/backend/DeviceServer';
import { Handler } from '../../../src/features/link/backend/handler';

describe('DeviceServer', () => {
    let routeHandlers: Record<string, (payload: any) => Promise<any>>;
    let handler: Handler;
    let server: DeviceServer;
    let mockCatalog: {
        listDeviceFqbns: jest.Mock;
        getDeviceByFqbn: jest.Mock;
        addRoot: jest.Mock;
    };

    beforeEach(() => {
        routeHandlers = {};
        handler = {
            emit: jest.fn(),
            stop: jest.fn().mockResolvedValue(undefined),
            handle: jest.fn((req, registeredHandler) => {
                routeHandlers[String(req.route)] = registeredHandler as unknown as (payload: any) => Promise<any>;
            })
        };

        server = new DeviceServer(handler);

        mockCatalog = {
            listDeviceFqbns: jest.fn().mockResolvedValue(['arduino:avr:uno', 'missing:fqbn']),
            getDeviceByFqbn: jest.fn(async (fqbn: string) => {
                if (fqbn === 'arduino:avr:uno') {
                    return {
                        name: 'Arduino Uno',
                        fqbn: 'arduino:avr:uno',
                        platform: 'arduino',
                        architecture: 'avr'
                    };
                }
                return null;
            }),
            addRoot: jest.fn().mockResolvedValue(undefined)
        };

        (server as unknown as { catalog: typeof mockCatalog }).catalog = mockCatalog;
    });

    test('registers expected routes', () => {
        expect(Object.keys(routeHandlers)).toEqual(expect.arrayContaining(['list', 'by-fqbn']));
    });

    test('list route returns only resolved devices', async () => {
        const result = await routeHandlers['list'](undefined);

        expect(mockCatalog.listDeviceFqbns).toHaveBeenCalledTimes(1);
        expect(mockCatalog.getDeviceByFqbn).toHaveBeenCalledWith('arduino:avr:uno');
        expect(mockCatalog.getDeviceByFqbn).toHaveBeenCalledWith('missing:fqbn');
        expect(result).toEqual([
            expect.objectContaining({
                fqbn: 'arduino:avr:uno'
            })
        ]);
    });

    test('by-fqbn route delegates lookup to catalog', async () => {
        const result = await routeHandlers['by-fqbn']({ fqbn: 'arduino:avr:uno' });

        expect(mockCatalog.getDeviceByFqbn).toHaveBeenCalledWith('arduino:avr:uno');
        expect(result).toEqual(expect.objectContaining({ fqbn: 'arduino:avr:uno' }));
    });

    test('addDevicePath delegates to catalog.addRoot', async () => {
        await server.addDevicePath('/tmp/devices');
        expect(mockCatalog.addRoot).toHaveBeenCalledWith('/tmp/devices');
    });

    test('stop delegates to underlying handler', async () => {
        await server.stop();
        expect(handler.stop).toHaveBeenCalledTimes(1);
    });
});
