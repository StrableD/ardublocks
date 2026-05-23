<script lang="ts">
    import { mode, setMode } from "mode-watcher";
    import { Switch } from '$lib/components/ui/switch/index.js';
    import { settings } from '$lib/settings.svelte';

    type AppThemeMode = 'light' | 'dark' | 'system';

    let { id }: { id?: string } = $props();

    function normalizeMode(value: unknown): AppThemeMode | undefined {
        if (value === 'light' || value === 'dark' || value === 'system') return value;
        return undefined;
    }

    let isDark = $derived(mode.current === 'dark');

    function onCheckedChange(checked: boolean) {
        const newMode: AppThemeMode = checked ? 'dark' : 'light';
        settings.value.theme = newMode;
        setMode(newMode);
    }
</script>

<Switch {id} checked={isDark} onCheckedChange={onCheckedChange} />