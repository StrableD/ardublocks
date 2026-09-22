<script lang="ts">
    import { Button } from '$lib/components/ui/button/index.js';
    import * as Card from '$lib/components/ui/card/index.js';
    import * as m from '$lib/paraglide/messages.js';
    import type { Extension } from './extension.ts';

    /**
     * Props for the ExtensionCard component.
     */
    interface ExtensionProps {
        /** The extension data to display. */
        extension: Extension;
        /** Indicates whether the extension is currently active. */
        isActive: boolean;
        /** Indicates whether the extension is a built-in extension (cannot be deactivated). */
        isBuiltin: boolean;
        /** Callback executed when the activate button is clicked. */
        onActivate: (extensionId: string) => void;
        /** Callback executed when the deactivate button is clicked. */
        onDeactivate: (extensionId: string) => void;
    }
    let data: ExtensionProps = $props();

    function handleActivate() {
        data.onActivate(data.extension.id);
    }
    function handleDeactivate() {
        data.onDeactivate(data.extension.id);
    }
</script>

<Card.Root class="w-full flex flex-col justify-between">
    <Card.Header>
        <div class="flex items-center justify-between gap-2">
            <Card.Title>{data.extension.name}</Card.Title>
            {#if data.isBuiltin}
                <span class="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{m['extension.builtin']()}</span>
            {:else if data.isActive}
                <span class="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">{m['extension.active']()}</span>
            {:else}
                <span class="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{m['extension.inactive']()}</span>
            {/if}
        </div>
        {#if data.extension.repository}
        <Card.Action>
            <a href={data.extension.repository} target="_blank">{m['extension.repository']()}</a>
        </Card.Action>
        {/if}
    </Card.Header>
    <Card.Content class="h-full">
    {data.extension.description}
    </Card.Content>
    <Card.Footer>
        {#if data.isBuiltin}
            <Button disabled variant="outline" class="w-full">{m['extension.builtin_active']()}</Button>
        {:else if data.isActive}
            <Button variant="destructive" class="w-full cursor-pointer" onclick={handleDeactivate}>{m['extension.deactivate']()}</Button>
        {:else}
            <Button class="w-full cursor-pointer" onclick={handleActivate}>{m['extension.activate']()}</Button>
        {/if}
    </Card.Footer>
</Card.Root>
