<script lang="ts">
    import { onMount } from 'svelte';
    import { ArrowLeft } from '@lucide/svelte';
    import type { BlockGui } from '@/platform/frontend/blockGui';
    import type { Extension } from '$lib/components/extensions/extension';
    import ExtensionCard from '$lib/components/extensions/ExtensionCard.svelte';
    import * as m from '$lib/paraglide/messages.js';

    interface ExtensionItem extends Extension {
        isActive: boolean;
        isBuiltin: boolean;
    }

    let gui = $state<BlockGui | undefined>(undefined);
    let extensionList = $state<ExtensionItem[]>([]);
    let isLoading = $state(true);

    async function loadExtensions() {
        if (!gui) return;
        isLoading = true;
        const available = await gui.listAvailableExtensions();
        extensionList = available.map(ext => ({
            id: ext.manifest.id,
            name: ext.manifest.name,
            description: ext.manifest.description,
            author: ext.manifest.authors?.join(', ') || 'Unknown',
            version: ext.manifest.version,
            repository: ext.manifest.repository,
            type: ext.origin,
            isActive: gui?.isExtensionActive(ext.manifest.id) ?? false,
            isBuiltin: ext.origin === 'builtin'
        }));
        isLoading = false;
    }

    onMount(() => {
        async function initializeBlockGui() {
            const { BlockGui } = await import('@/platform/frontend/blockGui');
            gui = await BlockGui.init();
            await loadExtensions();
        }

        initializeBlockGui();
    });

    async function handleActivate(id: string) {
        if (!gui) return;
        await gui.activateExtension(id);
        await loadExtensions();
    }

    async function handleDeactivate(id: string) {
        if (!gui) return;
        await gui.deactivateExtension(id);
        await loadExtensions();
    }
</script>

<main class="mx-auto flex h-full w-full flex-col">
    <div class="flex-1 min-h-0 border p-6">
        <header class="mb-6 flex items-center gap-4">
            <a
                href="/"
                class="flex items-center justify-center rounded-lg border border-border bg-background p-2 text-foreground transition-colors hover:bg-accent"
                title={m['extension.back_to_workspace']()}
            >
                <ArrowLeft class="h-5 w-5" />
            </a>
            <h1 class="text-2xl font-bold tracking-tight">{m['extension.title']()}</h1>
        </header>

        {#if isLoading}
            <p>{m['extension.loading']()}</p>
        {:else}
            <div class="grid grid-cols-4 gap-6 overflow-y-auto w-full max-h-[calc(100%-(1em+var(--spacing)*6))] p-1 scrollbar-none">
                {#each extensionList as ext}
                    <ExtensionCard
                        extension={ext}
                        isActive={ext.isActive}
                        isBuiltin={ext.isBuiltin}
                        onActivate={handleActivate}
                        onDeactivate={handleDeactivate}
                    />
                {/each}
            </div>
        {/if}
    </div>
</main>
