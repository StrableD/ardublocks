<script lang="ts">
    import * as Select from '$lib/components/ui/select/index.js';
    import { settings } from '$lib/settings.svelte';

    let { id }: { id?: string } = $props();

    const languages = [
        { value: 'en', label: 'English' },
        { value: 'de', label: 'German' }
    ];

    let value = $state(settings.value.language);

    function setLanguage(newLanguage: string) {
        settings.value.language = newLanguage;
    }

    const triggerContent = $derived(languages.find(f => f.value === value)?.label ?? 'Select language');
</script>

<Select.Root type="single" name="language" bind:value onValueChange={setLanguage}>
    <Select.Trigger {id} class="w-45">
        {triggerContent}
    </Select.Trigger>
    <Select.Content>
        <Select.Group>
            <Select.Label>Languages</Select.Label>
            {#each languages as language (language.value)}
                <Select.Item value={language.value} label={language.label}>
                    {language.label}
                </Select.Item>
            {/each}
        </Select.Group>
    </Select.Content>
</Select.Root>
