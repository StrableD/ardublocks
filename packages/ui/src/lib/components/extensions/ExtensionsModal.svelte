<script lang="ts">
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import type { BlockGui } from '$lib/controller/BlockGui';
    import type { Extension } from '$lib/components/extensions/extension';
    import ExtensionCard from '$lib/components/extensions/ExtensionCard.svelte';
    import * as m from '$lib/paraglide/messages.js';

    interface ExtensionItem extends Extension {
        isActive: boolean;
        isBuiltin: boolean;
    }

    let { open = $bindable<boolean>(false) } = $props();

    let gui = $state<BlockGui | undefined>(undefined);
    let extensionList = $state<ExtensionItem[]>([]);
    let isLoading = $state(true);
    let scrollContainer = $state<HTMLDivElement | undefined>(undefined);

    async function loadExtensions() {
        if (!gui) return;
        if (extensionList.length === 0) isLoading = true;
        const available = await gui.extensions.list();
        extensionList = available
            .map((ext) => ({
                id: ext.manifest.id,
                name: ext.manifest.name,
                description: ext.manifest.description,
                author: ext.manifest.authors?.join(', ') || 'Unknown',
                version: ext.manifest.version,
                repository: ext.manifest.repository,
                type: ext.origin,
                isActive: gui?.extensions.isActive(ext.manifest.id) ?? false,
                isBuiltin: ext.origin === 'builtin'
            }))
            .sort((a, b) => {
                if (a.isBuiltin !== b.isBuiltin) {
                    return a.isBuiltin ? 1 : -1;
                }
                return a.name.localeCompare(b.name);
            });
        isLoading = false;
    }

    $effect(() => {
        if (open && !gui) {
            async function initializeBlockGui() {
                const { BlockGui } = await import('$lib/controller/BlockGui');
                gui = await BlockGui.init();
                await loadExtensions();
            }

            initializeBlockGui();
        }
    });

    function syncExtensionState(id: string) {
        const savedScroll = scrollContainer?.scrollTop;
        const ext = extensionList.find((item) => item.id === id);
        if (ext && gui) {
            ext.isActive = gui.extensions.isActive(id);
        }
        if (savedScroll !== undefined && scrollContainer && scrollContainer.scrollTop !== savedScroll) {
            scrollContainer.scrollTop = savedScroll;
        }
    }

    async function handleActivate(id: string) {
        if (!gui) return;
        try {
            await gui.extensions.activate(id);
        } catch (err) {
            console.error(`Failed to activate extension ${id}:`, err);
        } finally {
            syncExtensionState(id);
        }
    }

    async function handleDeactivate(id: string) {
        if (!gui) return;
        try {
            await gui.extensions.deactivate(id);
        } catch (err) {
            console.error(`Failed to deactivate extension ${id}:`, err);
        } finally {
            syncExtensionState(id);
        }
    }
</script>

<Dialog.Root bind:open={open}>
    <Dialog.Content class="max-w-none w-screen h-screen overflow-hidden rounded-none border-none p-6 flex flex-col sm:max-w-none gap-0">
        <Dialog.Header class="mb-4 flex-none">
            <Dialog.Title>{m['extension.title']()}</Dialog.Title>
        </Dialog.Header>

        <div bind:this={scrollContainer} class="flex-1 overflow-y-auto p-1">
            {#if isLoading}
                <p class="text-muted-foreground">{m['extension.loading']()}</p>
            {:else}
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {#each extensionList as ext (ext.id)}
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
    </Dialog.Content>
</Dialog.Root>
