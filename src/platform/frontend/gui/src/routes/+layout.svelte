<script lang="ts">
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';
    import { browser } from '$app/environment';
    import { ModeWatcher } from "mode-watcher";
    import { settings } from '$lib/settings.svelte';
    import { onMount } from 'svelte';
    import { workspaceNode } from '$lib/stores/workspaceStore.js';

    if (browser) {
        (
            window as Window & {
                __ARDUBLOCKS_ENV__?: {
                    BACKEND_API_URL?: string;
                    NODE_ENV?: string;
                    PORT?: string;
                };
            }
        ).__ARDUBLOCKS_ENV__ = {
            BACKEND_API_URL: import.meta.env.VITE_BACKEND_API_URL,
            NODE_ENV: import.meta.env.MODE,
            PORT: import.meta.env.VITE_PORT
        };
    }

    var isAppReady = $state(false);

    onMount(async () => {
        if (!browser) return;
        const { BlockGui } = await import('@/platform/frontend/blockGui');
        const detachedElement = document.createElement('div');
        detachedElement.style.width = '100%';
        detachedElement.style.height = '100%';

        await BlockGui.init(detachedElement, (code) => {
            console.log("Generierter Code:", code);
        });

        workspaceNode.set(detachedElement);
        
        isAppReady = true;
    });

    settings.initSync();

    let { children } = $props();
</script>

<ModeWatcher />
<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{#if isAppReady}
    {@render children()}
{:else}
    <div class="flex h-screen w-full items-center justify-center">
        <p class="text-lg">Loading...</p>
    </div>
{/if}
