<!--
  @component
  ThemeToggle
  
  Switch toggle component switching between light and dark visual themes across the application,
  persisting user selection in settings and applying it via mode-watcher.
-->
<script lang="ts">
    import { mode, setMode } from "mode-watcher";
    import { Switch } from '$lib/components/ui/switch/index.js';
    import { settings } from '$lib/settings.svelte';

    /**
     * Allowed theme mode values.
     */
    type AppThemeMode = 'light' | 'dark' | 'system';

    /**
     * Properties accepted by the ThemeToggle component.
     */
    let { id }: { id?: string } = $props();

    /**
     * Helper to validate and normalize arbitrary mode input into a known AppThemeMode.
     *
     * @param value - Candidate value.
     */
    function normalizeMode(value: unknown): AppThemeMode | undefined {
        if (value === 'light' || value === 'dark' || value === 'system') return value;
        return undefined;
    }

    let isDark = $derived(mode.current === 'dark');

    /**
     * Handles theme toggle switch changes, persisting to settings and updating mode-watcher.
     *
     * @param checked - True if dark mode is selected.
     */
    function onCheckedChange(checked: boolean) {
        const newMode: AppThemeMode = checked ? 'dark' : 'light';
        settings.value.theme = newMode;
        setMode(newMode);
    }
</script>

<Switch {id} checked={isDark} onCheckedChange={onCheckedChange} />