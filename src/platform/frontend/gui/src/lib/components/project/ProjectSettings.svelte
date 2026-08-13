<script lang="ts">
    import * as InputGroup from '$lib/components/ui/input-group/index.js';
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as Field from '$lib/components/ui/field/index.js';
    import { Input } from '$lib/components/ui/input/index.js';
    import { Settings } from '@lucide/svelte';
    import { onMount } from 'svelte';
    import { projectTitle, selectedLanguage, selectedDevice, selectedPort } from '$lib/stores/projectStore';
    import { get } from 'svelte/store';
    import type { Device } from '@/contracts/types/Devices';
    import PortSelect from '../hardware/PortSelect.svelte';
    import DeviceSelect from '../hardware/DeviceSelect.svelte';
    import * as m from '$lib/paraglide/messages.js';
    import type { BlockGui } from '$lib/controller/BlockGui';

    let projectName = $state('');
    let language = $state('');
    let device = $state<Device | undefined>();
    let port = $state<string | undefined>();

    let gui = $state<BlockGui | undefined>(undefined);

    let openProjectSettings = $state(false);

    let ports = $state<Map<string, Device | undefined>>(new Map());
    let devices = $state<Device[]>([]);
    let selectedDeviceIndex = $state(-1);

    onMount(() => {
        projectName = get(projectTitle);
        language = get(selectedLanguage) ?? '';
        device = get(selectedDevice);
        port = get(selectedPort);

        async function initializeBlockGui() {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            gui = await BlockGui.init();
        }

        initializeBlockGui();
    });

    $effect(() => {
        if (selectedDeviceIndex >= 0 && selectedDeviceIndex < devices.length) {
            const selected = devices[selectedDeviceIndex];
            if (device?.getFQBN() !== selected.getFQBN()) {
                device = selected;
            }
        } else if (selectedDeviceIndex === -1) {
            device = undefined;
        }
    });

    $effect(() => {
        if (device && devices.length > 0) {
            const index = devices.findIndex(d => d.getFQBN() === device?.getFQBN());
            if (index !== selectedDeviceIndex) {
                selectedDeviceIndex = index;
            }
        } else {
            selectedDeviceIndex = -1;
        }
    });

    function handleSave() {
        projectTitle.set(projectName);
        selectedLanguage.set('arduino'); // For now, only Arduino is supported
        selectedDevice.set(device);
        if (device && gui) {
            gui.device.setCurrentDevice(device.getFQBN());
        }
        selectedPort.set(port);
        openProjectSettings = false;
    }

    /** Returns a list of available serial ports
     * In Web, serial devices dialog is opened
     * In Electron, list is returned directly
     */
    async function getPorts(): Promise<Map<string, string | undefined>> {
        const availablePorts = (await gui?.device.listConnectedDevices()) || [];
        const portList = availablePorts.filter(port => port.board.port !== undefined).map((port): [string, Device | undefined] => [port.board.port!, port.device]);
        ports = new Map<string, Device | undefined>(portList);

        return new Map(portList.map(port => [port[0], port[1]?.getName()]));
    }

    function handlePortChange(newPort: string) {
        port = newPort;
        device = ports.get(newPort);
    }

    async function openSettings() {
        openProjectSettings = true;
        if (gui) {
            devices = await gui.device.listAvailableDevices();
        }
    }
</script>

<div class="flex flex-row w-90 h-9">
    <Input class="h-full" bind:value={projectName} name="serialInput" placeholder={m['project_settings.name_placeholder']()} disabled />
    <Button size="icon-lg" onclick={openSettings}><Settings /></Button>
</div>

<!--<InputGroup.Root class="w-90">
    <InputGroup.Input bind:value={projectName} name="serialInput" placeholder={m['project_settings.name_placeholder']()} disabled />
    <InputGroup.Addon align="inline-end">
        <Button size="sm" onclick={openSettings} disabled={false}><Settings /></Button>
    </InputGroup.Addon>
</InputGroup.Root>-->

<Dialog.Root bind:open={openProjectSettings}>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>{m['project_settings.title']()}</Dialog.Title>
        </Dialog.Header>

        <Field.Set>
            <Field.Group>
                <Field.Field>
                    <Field.Label>{m['project_settings.name_label']()}</Field.Label>
                    <Input id="filename" name="filename" placeholder={m['project_settings.name_placeholder']()} bind:value={projectName} />
                </Field.Field>
                <Field.Field>
                    <Field.Label>{m['project_settings.board_label']()}</Field.Label>
                    {#await getPorts()}
                        <p>{m['project_settings.loading_ports']()}</p>
                    {:then ports}
                        <PortSelect {ports} initialPort={port} onPortChange={handlePortChange} />
                    {/await}
                </Field.Field>
                <Field.Field>
                    <Field.Label>{m['hardware.devices_label']()}</Field.Label>
                    {#if devices.length === 0}
                        <p>{m['project_settings.loading_devices']()}</p>
                    {:else}
                        <DeviceSelect {devices} bind:selectedDevice={selectedDeviceIndex} />
                    {/if}
                </Field.Field>
                <!-- <Field.Field>
                    <Field.Label>Language</Field.Label>
                    <Input id="language" name="language" placeholder="Language" />
                </Field.Field> -->
            </Field.Group>
        </Field.Set>

        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'destructive' })}>{m['prompt.cancel']()}</Dialog.Close>
            <Button onclick={handleSave} type="submit">{m['project_settings.save_button']()}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
