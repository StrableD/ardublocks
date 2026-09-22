<script lang="ts">
    import { tick } from 'svelte';
    import { cn } from '$lib/utils.js';
    import { Button } from '$lib/components/ui/button/index.js';
    import * as Card from '$lib/components/ui/card/index.js';
    import * as Select from '$lib/components/ui/select/index.js';
    import * as InputGroup from '$lib/components/ui/input-group/index.js';
    import * as m from '$lib/paraglide/messages.js';
    import type { SerialDataCallback } from '@/features';

    /**
     * Properties for the SerialConsole component.
     */
    interface SerialConsoleProps {
        /**
         * Indicates whether the serial connection is currently open and available.
         */
        isSerialAvailable?: boolean;

        /**
         * Callback function to execute when the user submits data to be sent.
         */
        sendSerialData: SerialDataCallback;

        /**
         * Callback function to execute when the user selects a new baud rate.
         */
        onUpdateBaudRate: (baudRate: number) => void;

        /**
         * An array of string logs representing the serial output history.
         */
        log?: string[];

        /**
         * Additional CSS classes to apply to the component container.
         */
        class?: string;
    }

    let { isSerialAvailable = false, sendSerialData, onUpdateBaudRate, log = $bindable<string[]>([]), class: className }: SerialConsoleProps = $props();

    let inputValue = $state('');
    let logScrollContainer: HTMLDivElement | null = null;
    let stickToBottom = $state(true);
    let logText = $derived(log.join(''));

    function isNearBottom() {
        if (!logScrollContainer) return true;
        return logScrollContainer.scrollHeight - logScrollContainer.scrollTop - logScrollContainer.clientHeight < 16;
    }

    async function maybeScrollToBottom(force = false) {
        if (!logScrollContainer) return;
        await tick();
        if (force || stickToBottom) {
            logScrollContainer.scrollTop = logScrollContainer.scrollHeight;
        }
    }

    function handleLogScroll() {
        stickToBottom = isNearBottom();
    }

    /**
     * Appends new text to the serial log output.
     * Automatically scrolls to the bottom if the user was already near the bottom.
     * @param text - The string to append.
     */
    export async function append(text: string) {
        const shouldAutoScroll = isNearBottom();
        if (text) {
            log = [...log, text];
        }
        stickToBottom = shouldAutoScroll;
        await maybeScrollToBottom(shouldAutoScroll);
    }

    /**
     * Clears all log entries from the serial console.
     */
    export async function clear() {
        log = [];
        stickToBottom = true;
        await tick();
        if (logScrollContainer) {
            logScrollContainer.scrollTop = 0;
        }
    }

    async function handleSubmit(event: Event) {
        event.preventDefault();
        if (!isSerialAvailable) return;
        if (!inputValue) return;

        const value = inputValue;
        const shouldAutoScroll = isNearBottom();
        const needsNewline = logText.length > 0 && !logText.endsWith('\n');

        sendSerialData(value);
        log = needsNewline ? [...log, '\n', `> ${value}\n`] : [...log, `> ${value}\n`];
        inputValue = '';

        stickToBottom = shouldAutoScroll;
        await maybeScrollToBottom(shouldAutoScroll);
    }

    const baudRates = [9600, 19200, 38400, 57600, 115200];
    let baudRate = $state('115200');
</script>

<Card.Root class={cn('flex h-full min-h-0 w-full flex-col', className)} size="sm" aria-label={m['serial.monitor_title']()}>
    <Card.Header class="border-b">
        <Card.Title>{m['serial.monitor_title']()}</Card.Title>
        <Card.Action>
            <Select.Root type="single" name="baudRate" bind:value={baudRate} onValueChange={(value) => onUpdateBaudRate(parseInt(value))}>
                <Select.Trigger class="w-[180px]">
                    {baudRate}
                </Select.Trigger>
                <Select.Content>
                    <Select.Group>
                        <Select.Label>{m['serial.baud_rate']()}</Select.Label>
                        {#each baudRates as rate}
                            <Select.Item value={rate.toString()} label={rate.toString()} >
                                {rate}
                            </Select.Item>
                        {/each}
                    </Select.Group>
                </Select.Content>
            </Select.Root>
        </Card.Action>
    </Card.Header>
    <Card.Content class="flex min-h-0 flex-1 flex-col gap-2">
        {#if !isSerialAvailable}
            <div class="text-muted-foreground">{m['serial.not_available']()}</div>
        {/if}

        <div
            class="border-input dark:bg-input/30 flex min-h-0 flex-1 flex-col overflow-auto border bg-transparent"
            aria-label={m['serial.log']()}
            bind:this={logScrollContainer}
            onscroll={handleLogScroll}
        >
            <pre class="text-foreground w-full whitespace-pre-wrap wrap-break-word p-2 text-xs">{logText}</pre>
        </div>

        <form class="flex items-center gap-2" onsubmit={handleSubmit}>
            <InputGroup.Root>
                <InputGroup.Input bind:value={inputValue} name="serialInput" placeholder={m['serial.placeholder']()} disabled={!isSerialAvailable} />
                <InputGroup.Addon align="inline-end">
                    <Button type="submit" size="sm" disabled={!isSerialAvailable}>{m['serial.send']()}</Button>
                </InputGroup.Addon>
            </InputGroup.Root>
        </form>
    </Card.Content>
</Card.Root>
