<!--
  @component
  ExtensionsPage
  
  Gallery view listing all builtin, first-party, and third-party extensions, allowing users
  to browse descriptions, view repository links, and activate or deactivate extensions in their project.
-->
<script lang="ts">
import { logger } from '@ardublocks/logging/frontend';
import { ArrowLeft } from '@lucide/svelte';
import { onMount } from 'svelte';
import ExtensionCard from '#lib/components/extensions/ExtensionCard.svelte';
import type { Extension } from '#lib/components/extensions/extension.ts';
import type { BlockGui } from '#lib/controller/BlockGui.ts';
import * as m from '#lib/paraglide/messages.js';

/**
 * Internal view model representing an extension item with active and builtin flags.
 */
interface ExtensionItem extends Extension {
    /** Whether the extension is currently active in the workspace. */
    isActive: boolean;
    /** Whether the extension is a core builtin extension. */
    isBuiltin: boolean;
}

let gui = $state<BlockGui | undefined>(undefined);
let extensionList = $state<ExtensionItem[]>([]);
let isLoading = $state(true);
let scrollContainer = $state<HTMLDivElement | undefined>(undefined);

/**
 * Fetches metadata for all registered extensions and builds the presentation list.
 */
async function loadExtensions() {
    if (!gui) {
        return;
    }
    if (extensionList.length === 0) {
        isLoading = true;
    }
    const available = await gui.extensions.list();
    extensionList = available
        .map(ext => ({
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

/**
 * Initializes BlockGui and queries extension status on mount.
 */
onMount(() => {
    async function initializeBlockGui() {
        const { BlockGui } = await import('#lib/controller/BlockGui.ts');
        gui = await BlockGui.init();
        await loadExtensions();
    }

    initializeBlockGui();
});

function syncExtensionState(id: string) {
    const savedScroll = scrollContainer?.scrollTop;
    const ext = extensionList.find(item => item.id === id);
    if (ext && gui) {
        ext.isActive = gui.extensions.isActive(id);
    }
    if (savedScroll !== undefined && scrollContainer && scrollContainer.scrollTop !== savedScroll) {
        scrollContainer.scrollTop = savedScroll;
    }
}

/**
 * Activates an extension and refreshes the list view.
 *
 * @param id - Extension identifier.
 */
async function handleActivate(id: string) {
    if (!gui) {
        return;
    }
    try {
        await gui.extensions.activate(id);
    } catch (err) {
        logger.error(`Failed to activate extension ${id}`, { error: String(err) });
    } finally {
        syncExtensionState(id);
    }
}

/**
 * Deactivates an extension and refreshes the list view.
 *
 * @param id - Extension identifier.
 */
async function handleDeactivate(id: string) {
    if (!gui) {
        return;
    }
    try {
        await gui.extensions.deactivate(id);
    } catch (err) {
        logger.error(`Failed to deactivate extension ${id}`, { error: String(err) });
    } finally {
        syncExtensionState(id);
    }
}
</script>


<main class="mx-auto flex h-full w-full flex-col">
	<div class="flex-1 min-h-0 border p-6">
		<header class="mb-6 flex items-center gap-4">
			<a
				href="/"
				class="flex items-center justify-center rounded-lg border border-border bg-background p-2 text-foreground transition-colors hover:bg-accent"
				title={m["extension.back_to_workspace"]()}
			>
				<ArrowLeft class="h-5 w-5" />
			</a>
			<h1 class="text-2xl font-bold tracking-tight">
				{m["extension.title"]()}
			</h1>
		</header>

		{#if isLoading}
			<p>{m["extension.loading"]()}</p>
		{:else}
			<div
				bind:this={scrollContainer}
				class="grid grid-cols-4 gap-6 overflow-y-auto w-full max-h-[calc(100%-(1em+var(--spacing)*6))] p-1 scrollbar-none"
			>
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
</main>
