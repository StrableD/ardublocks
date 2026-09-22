<script lang="ts">
    import * as Select from '$lib/components/ui/select/index.js';
    import * as m from '$lib/paraglide/messages.js';
    import { Device } from '@/contracts/types/Devices';

    /**
     * Properties for the DeviceSelect component.
     */
    interface DeviceSelectProps {
        /**
         * List of available devices to choose from.
         */
        devices: Device[];
        /**
         * The index of the currently selected device, two-way bindable.
         */
        selectedDevice?: number;
    }
    let { devices, selectedDevice = $bindable<number>(-1) }: DeviceSelectProps = $props();

    let value = $state('');

    $effect(() => {
        if (selectedDevice >= 0 && selectedDevice < devices.length) {
            value = devices[selectedDevice].getFQBN() ?? '';
        } else {
            value = '';
        }
    });

    function hasFqbn(device: Device): device is Device & { fqbn: string } {
        return typeof device.getFQBN() === 'string' && device.getFQBN().length > 0;
    }

    const availableDevices = $derived(devices.filter(hasFqbn));

    function setDevice(newDevice: string) {
        value = newDevice;
        selectedDevice = devices.findIndex(device => device.getFQBN() === newDevice);
    }

    const triggerContent = $derived(availableDevices.find(device => device.fqbn === value)?.getName() ?? m['hardware.select_device']());
</script>

<Select.Root type="single" name="device" bind:value onValueChange={setDevice}>
    <Select.Trigger class="w-45">
        {triggerContent}
    </Select.Trigger>
    <Select.Content>
        <Select.Group>
            <Select.Label>{m['hardware.devices_label']()}</Select.Label>
            {#each availableDevices as device (device.fqbn)}
                <Select.Item value={device.fqbn} label={device.getName()}>
                    {device.getName()}
                </Select.Item>
            {/each}
        </Select.Group>
    </Select.Content>
</Select.Root>