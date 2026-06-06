<script lang="ts">
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';
    import { browser } from '$app/environment';
    import { ModeWatcher } from "mode-watcher";
    import { settings } from '$lib/settings.svelte';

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

    settings.initSync();

    let { children } = $props();
</script>

<ModeWatcher />
<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
