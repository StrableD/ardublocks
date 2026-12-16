/**
 * @fileoverview Registry managing modular backend runtimes for ArduBlocks GUI.
 */

import { ArduinoRuntime } from '@ardublocks/arduino-cli/frontend';
import { DeviceRuntime } from '@ardublocks/devices/frontend';
import { ExtensionRuntime } from '@ardublocks/extensions/frontend';

export interface Runtimes {
    arduino: ArduinoRuntime;
    device: DeviceRuntime;
    extension: ExtensionRuntime;
    [key: string]: unknown;
}

export type RuntimeFactory<T> = () => T | Promise<T>;

export class RuntimeRegistry {
    private factories = new Map<string, RuntimeFactory<unknown>>();
    private instances = new Map<string, unknown>();

    register<K extends keyof Runtimes>(name: K, factory: RuntimeFactory<Runtimes[K]>): void;
    register<T = unknown>(name: string, factory: RuntimeFactory<T>): void;
    register(name: string, factory: RuntimeFactory<unknown>): void {
        this.factories.set(name, factory);
    }

    async get<T = unknown>(name: string): Promise<T> {
        if (!this.instances.has(name)) {
            const factory = this.factories.get(name);
            if (!factory) {
                throw new Error(`Runtime '${name}' is not registered`);
            }
            const instance = await factory();
            this.instances.set(name, instance);
        }
        return this.instances.get(name) as T;
    }

    async initAll(): Promise<Runtimes> {
        for (const name of this.factories.keys()) {
            await this.get(name);
        }
        return Object.fromEntries(this.instances) as unknown as Runtimes;
    }
}

export function createDefaultRuntimeRegistry(): RuntimeRegistry {
    const registry = new RuntimeRegistry();
    registry.register('arduino', () => new ArduinoRuntime());
    registry.register('device', () => new DeviceRuntime());
    registry.register('extension', () => new ExtensionRuntime());
    return registry;
}
