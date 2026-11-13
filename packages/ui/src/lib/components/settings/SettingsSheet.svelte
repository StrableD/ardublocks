<!--
  @component
  SettingsSheet
  
  Slide-out drawer panel enabling configuration of global application preferences like interface language and dark mode.
-->
<script lang="ts">
    import * as Sheet from '$lib/components/ui/sheet/index.js';
    import { Label } from '$lib/components/ui/label/index.js';
    import * as m from '$lib/paraglide/messages.js';

    import LanguageSelect from './LanguageSelect.svelte';
    import ThemeToggle from './ThemeToggle.svelte';

    /**
     * Properties accepted by the SettingsSheet component.
     */
    interface SettingsSheetProps {
        /** Bindable boolean controlling the open state of the side drawer. */
        open?: boolean;
    }

    let { open = $bindable<boolean>() }: SettingsSheetProps = $props();
</script>


<Sheet.Root bind:open={open}>
    <Sheet.Content side="right">
        <Sheet.Header>
            <Sheet.Title>{m['settings.title']()}</Sheet.Title>
        </Sheet.Header>
        <div class="grid flex-1 auto-rows-min gap-6 px-4">
            <div class="grid gap-3">
                <Label for="language" class="text-end">{m['settings.language']()}</Label>
                <LanguageSelect id="language"/>
            </div>
            <div class="grid gap-3">
                <Label for="theme" class="text-end">{m['settings.dark_theme']()}</Label>
                <ThemeToggle id="theme"/>
            </div>
        </div>
    </Sheet.Content>
</Sheet.Root>
