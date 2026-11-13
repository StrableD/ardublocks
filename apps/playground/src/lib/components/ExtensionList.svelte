<script lang="ts">
    import { listExtensions } from '$lib/api/clients';
    import type { FrontendExtensionMetadata } from '@/features/extensions/frontend/types';
    import InstallButton from './InstallButton.svelte';

    const extensions: FrontendExtensionMetadata[] = $state([]);

    const loadExtensions = async () => {
        await listExtensions().then(list => extensions.push(...list));
    };

    const props = $props();
</script>

{#snippet listEntry(entry: FrontendExtensionMetadata)}
    <div class="entry">
        <h2>{entry.manifest.name}</h2>
        <h4>{entry.manifest.id} – {entry.origin} – {entry.manifest.version}</h4>
        <p>{entry.manifest.description}</p>
        <InstallButton extension={entry}></InstallButton>
    </div>
{/snippet}

<div class="list-container">
    <button onclick={loadExtensions}>Reload</button>
    <div class="list" {...props}>
        {#each extensions as extension (extension.manifest.id)}
            <hr class="rule" />
            {@render listEntry(extension)}
        {/each}
    </div>
</div>

<style>
    .list-container {
        min-width: 450px;
        background-color: lightcyan;
        max-height: 100vh;
        align-items: center;
        display: flex;
        flex-direction: column;
    }
    .list {
        overflow-y: scroll;
    }
    .entry {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    .entry {
        & h2,
        h4,
        p {
            margin: 0pt;
            padding: 2pt;
        }
    }
    .rule {
        color: #bbb;
        margin-block: 2px;
        margin-inline: 5px;
    }
</style>
