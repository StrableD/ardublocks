<script lang="ts">
    import * as Select from '$lib/components/ui/select/index.js';
    import * as m from '$lib/paraglide/messages.js';

    import { untrack } from 'svelte';

    /**
     * Props for the PortSelect component.
     */
    interface PortSelectProps {
        /** Map of port IDs to their display names. */
        ports: Map<string, string | undefined>;
        /** Callback executed when a new port is selected. */
        onPortChange?: (newPort: string) => void;
        /** The ID of the initially selected port. */
        initialPort?: string;
    }
    let { ports, initialPort, onPortChange }: PortSelectProps = $props();

    let selectedPort = $state<string | undefined>(untrack(() => initialPort));

    $effect(() => {
        if (initialPort !== undefined && initialPort !== selectedPort) {
            selectedPort = initialPort;
        }
    });

    function setPort(newPort: string) {
        selectedPort = newPort;
        onPortChange?.(newPort);
    }

    const triggerContent = $derived(
        selectedPort ? (ports.get(selectedPort) ?? selectedPort) : m['hardware.select_port']()
    );
</script>

<Select.Root type="single" name="device" bind:value={selectedPort} onValueChange={setPort}>
    <Select.Trigger class="w-45">
        {triggerContent}
    </Select.Trigger>
    <Select.Content>
        <Select.Group>
            <Select.Label>{m['hardware.ports_label']()}</Select.Label>
            {#each ports as device}
                <Select.Item value={device[0]} label={device[1] ?? m['hardware.unknown_device']()}>
                    <div class="flex flex-col items-start gap-1">
                        <span class="font-medium leading-none">{device[1] ?? m['hardware.unknown_device']()}</span>
                        <span class="text-xs text-muted-foreground">{m['hardware.port_name']({ port: device[0] })}</span>
                    </div>
                    {device[1] ?? m['hardware.unknown_device']()}
                </Select.Item>
            {/each}
        </Select.Group>
    </Select.Content>
</Select.Root>
