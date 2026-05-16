import { ClientFactory } from './ClientFactory';

export { ClientFactory } from './ClientFactory';
export type * from './Client';
export type * from './transport';
export type * from './HttpClient';
export type * from './IpcClient';

export async function createClients() {
    const isElectron = Boolean(typeof window !== 'undefined' && window.electron);

    if (isElectron) {
        return await ClientFactory.createIpcClients();
    } else {
        return await ClientFactory.createHttpClients(); //TODO: include backend URLs setting.
    }
}