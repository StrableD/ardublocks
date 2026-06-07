<script lang="ts">
    import * as Resizable from '$lib/components/ui/resizable/index.js';

    import { onMount } from 'svelte';
    import type { BlockGui } from '@/platform/frontend/blockGui';
    import * as Card from '$lib/components/ui/card/index.js';
    import type { Extension } from '$lib/components/extensions/extension';
    import ExtensionCard from '$lib/components/extensions/ExtensionCard.svelte';

    let gui = $state<BlockGui | undefined>(undefined);

    onMount(() => {
        async function initializeBlockGui() {
            const { BlockGui } = await import('@/platform/frontend/blockGui');
            gui = await BlockGui.init();
        }

        initializeBlockGui();
    });

    async function getExtensions(): Promise<Extension[]> {
        const extensions = (await gui?.listAvailableExtensions()) || [];
        return extensions.map(ext => ({
            id: ext.manifest.id,
            name: ext.manifest.name,
            description: ext.manifest.description,
            author: ext.manifest.authors?.join(', ') || 'Unknown',
            version: ext.manifest.version,
            repository: ext.manifest.repository,
            type: ext.origin
        }));
    }


    function handleInstall(id: string) {
        gui?.unloadExtension(id);
    }

    function handleUninstall(id: string) {
        gui?.activateExtension(id);
    }
</script>

<main class="mx-auto flex h-full w-full flex-col">
    <div class="flex-1 min-h-0 border p-8">
    {#await getExtensions()}
        <p>Loading extensions...</p>
    {:then extensions}
        <div class="grid grid-cols-4 gap-4">
            {#each extensions as ext}
                <ExtensionCard
                    extension={ext}
                    isInstalled={false}
                    onInstall={handleInstall}
                    onUninstall={handleUninstall}
                />
            {/each}
        </div>
    {/await}
    </div>
</main>
