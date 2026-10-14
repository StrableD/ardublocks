<!--
  @component
  ProjectSettings
  
  Header toolbar item and modal dialog for configuring project settings: project name, target microcontroller board, and serial port.
-->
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
    import type { Device } from '@ardublocks/devices';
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
    let portsMap = $state<Map<string, string | undefined>>(new Map());
    let devices = $state<Device[]>([]);
    let selectedDeviceIndex = $state(-1);
    let isLoadingDevices = $state(false);
    let isLoadingPorts = $state(false);

    /**
     * Initializes component state from project stores and initializes the BlockGui controller.
     */
    onMount(() => {
        projectName = get(projectTitle);
        language = get(selectedLanguage) ?? '';
        device = get(selectedDevice);
        port = get(selectedPort);
        if (port) {
            portsMap.set(port, port);
        }

        async function initializeBlockGui() {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            gui = await BlockGui.init();
            await Promise.all([
                loadDevices(),
                loadPorts()
            ]);
        }

        initializeBlockGui();
    });

    /**
     * Synchronizes the selected Device object when the device dropdown index changes.
     */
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

    /**
     * Synchronizes the dropdown index when the active Device object changes.
     */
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

    /**
     * Persists updated project configuration into global Svelte stores and closes the modal.
     */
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

    /**
     * Loads available platform devices from Arduino runtime.
     */
    async function loadDevices() {
        if (!gui) {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            gui = await BlockGui.init();
        }
        isLoadingDevices = true;
        try {
            devices = await gui.device.listAvailableDevices();
        } catch (err) {
            console.warn("Could not load devices:", err);
        } finally {
            isLoadingDevices = false;
        }
    }

    /**
     * Retrieves a list of available serial ports from connected boards.
     */
    async function loadPorts() {
        if (!gui) {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            gui = await BlockGui.init();
        }
        isLoadingPorts = true;
        try {
            const availablePorts = (await gui?.device.listConnectedDevices(true)) || [];
            const portList = availablePorts
                .filter(item => item.board?.port != null)
                .map((item): [string, Device | undefined] => [item.board.port!, item.device]);
            ports = new Map<string, Device | undefined>(portList);

            const newMap = new Map(portList.map(p => [
                p[0],
                p[1]?.getName() || p[0]
            ]));
            if (port && !newMap.has(port)) {
                newMap.set(port, port);
            }
            portsMap = newMap;
        } catch (err) {
            console.warn("Could not load ports:", err);
        } finally {
            isLoadingPorts = false;
        }
    }

    /**
     * Updates port selection and auto-selects matching board device definition.
     *
     * @param newPort - The newly selected serial port identifier.
     */
    function handlePortChange(newPort: string) {
        port = newPort;
        const matched = ports.get(newPort);
        if (matched) {
            device = matched;
        }
    }

    /**
     * Opens the project settings dialog and populates available devices and ports in background if needed.
     */
    async function openSettings() {
        openProjectSettings = true;
        projectName = get(projectTitle);
        device = get(selectedDevice);
        port = get(selectedPort);
        if (port && !portsMap.has(port)) {
            portsMap.set(port, port);
        }

        if (devices.length === 0) {
            void loadDevices();
        }
        if (portsMap.size === 0) {
            void loadPorts();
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
                    <div class="flex items-center justify-between">
                        <Field.Label>{m['project_settings.board_label']()}</Field.Label>
                        <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={loadPorts} disabled={isLoadingPorts}>
                            {isLoadingPorts ? "Refreshing..." : "Refresh"}
                        </Button>
                    </div>
                    <PortSelect ports={portsMap} initialPort={port} onPortChange={handlePortChange} />
                </Field.Field>
                <Field.Field>
                    <Field.Label>{m['hardware.devices_label']()}</Field.Label>
                    {#if devices.length === 0 && isLoadingDevices}
                        <p class="text-xs text-muted-foreground">{m['project_settings.loading_devices']()}</p>
                    {:else if devices.length === 0}
                        <p class="text-xs text-muted-foreground">No devices available</p>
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
