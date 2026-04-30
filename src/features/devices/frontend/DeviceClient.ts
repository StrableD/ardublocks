import { Client } from '@/features/link/frontend/Client';
import { Device } from '@/contracts/types/Devices';
import { Method } from '@/features/link/types';

export type DeviceApi = {
    list: { req: void; res: Device[] };
    'by-fqbn': { req: { fqbn: string }; res: Device | null };
};

export class DeviceClient extends Client<DeviceApi> {
    protected featurePrefix: string = 'device';

    list(): Promise<Device[]> {
        return this.call<'list'>({
            name: 'list',
            method: Method.GET
        }).then(res => res.data || []);
    }

    getByFqbn(fqbn: string): Promise<Device | null> {
        return this.call<'by-fqbn'>(
            {
                name: 'by-fqbn',
                method: Method.GET
            },
            { fqbn }
        ).then(res => res.data || null);
    }
}
