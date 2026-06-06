<script lang="ts">
    import { tick } from 'svelte';
    import { cn } from '$lib/utils.js';
    import { Button } from '$lib/components/ui/button/index.js';
    import * as Card from '$lib/components/ui/card/index.js';
    import * as InputGroup from '$lib/components/ui/input-group/index.js';

    interface SerialConsoleProps {
        isSerialAvailable?: boolean;
        sendSerialData: (data: string) => void;
        log?: string[];
        class?: string;
    }

    let { isSerialAvailable = false, sendSerialData, log = $bindable<string[]>([]), class: className }: SerialConsoleProps = $props();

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

    export async function append(text: string) {
        const shouldAutoScroll = isNearBottom();
        if (text) {
            log = [...log, text];
        }
        stickToBottom = shouldAutoScroll;
        await maybeScrollToBottom(shouldAutoScroll);
    }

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
</script>

<Card.Root class={cn('flex h-full min-h-0 w-full flex-col', className)} size="sm" aria-label="Serial Monitor">
    <Card.Header class="border-b">
        <Card.Title>Serial Monitor</Card.Title>
    </Card.Header>
    <Card.Content class="flex min-h-0 flex-1 flex-col gap-2">
        {#if !isSerialAvailable}
            <div class="text-muted-foreground">Serial not available</div>
        {/if}

        <div
            class="border-input dark:bg-input/30 flex min-h-0 flex-1 flex-col overflow-auto border bg-transparent"
            aria-label="Serial log"
            bind:this={logScrollContainer}
            onscroll={handleLogScroll}
        >
            <pre class="text-foreground w-full whitespace-pre-wrap wrap-break-word p-2 text-xs">{logText}</pre>
        </div>

        <form class="flex items-center gap-2" onsubmit={handleSubmit}>
            <InputGroup.Root>
                <InputGroup.Input bind:value={inputValue} name="serialInput" placeholder="Type a command" disabled={!isSerialAvailable} />
                <InputGroup.Addon align="inline-end">
                    <Button type="submit" size="sm" disabled={!isSerialAvailable}>Send</Button>
                </InputGroup.Addon>
            </InputGroup.Root>
        </form>
    </Card.Content>
</Card.Root>
