<script lang="ts">
    import { Button } from '$lib/components/ui/button/index.js';
    import * as Card from '$lib/components/ui/card/index.js';
    import * as m from '$lib/paraglide/messages.js';
    import type { Extension } from './extension.ts';

    interface ExtensionProps {
        extension: Extension;
        isInstalled: boolean;
        onInstall: (extensionId: string) => void;
        onUninstall: (extensionId: string) => void;
    }
    let data: ExtensionProps = $props();

    function handleInstall() {
        data.onInstall(data.extension.id);
    }
    function handleUninstall() {
        data.onUninstall(data.extension.id);
    }
</script>

<Card.Root class="w-full">
    <Card.Header>
        <Card.Title>{data.extension.name}</Card.Title>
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
        {#if data.isInstalled}
            <Button variant="destructive" class="w-full cursor-pointer" onclick={handleUninstall}>{m['extension.uninstall']()}</Button>
        {:else}
            <Button class="w-full cursor-pointer" onclick={handleInstall}>{m['extension.install']()}</Button>
        {/if}
    </Card.Footer>
</Card.Root>
