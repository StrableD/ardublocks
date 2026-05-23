<script lang="ts">
    import * as Sheet from '$lib/components/ui/sheet/index.js';
    import { buttonVariants } from '$lib/components/ui/button/index.js';
    import { Label } from '$lib/components/ui/label/index.js';

    import LanguageSelect from './LanguageSelect.svelte';
    import ThemeToggle from './ThemeToggle.svelte';


    let { open = $bindable<Boolean>() } = $props();
</script>

<Sheet.Root bind:open={open}>
    <Sheet.Content side="right">
        <Sheet.Header>
            <Sheet.Title>Settings</Sheet.Title>
        </Sheet.Header>
        <div class="grid flex-1 auto-rows-min gap-6 px-4">
            <div class="grid gap-3">
                <Label for="language" class="text-end">Language</Label>
                <LanguageSelect id="language"/>
            </div>
            <div class="grid gap-3">
                <Label for="theme" class="text-end">Dark Theme</Label>
                <ThemeToggle id="theme"/>
            </div>
        </div>
    </Sheet.Content>
</Sheet.Root>
