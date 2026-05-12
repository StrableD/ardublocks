<script lang="ts">
    import './layout.css';
    import favicon from '$lib/assets/favicon.svg';

    import { settings } from '$lib/settings.svelte';

    settings.initSync();

    let { children } = $props();
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{@render children()}
