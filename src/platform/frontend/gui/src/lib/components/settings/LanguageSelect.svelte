<script lang="ts">
    import * as Select from '$lib/components/ui/select/index.js';
    import { settings } from '$lib/settings.svelte';
    import { getLocale, setLocale } from '$lib/paraglide/runtime';

    let { id }: { id?: string } = $props();

    const languages = [
        { value: 'en', label: 'English' },
        { value: 'de', label: 'Deutsch' }
    ];

    const value = $derived(getLocale());

    function setLanguage(newLanguage: string) {
        settings.value.language = newLanguage;
        setLocale(newLanguage as any);
    }

    const triggerContent = $derived(languages.find(f => f.value === value)?.label ?? 'Select language');
</script>

<Select.Root type="single" name="language" value={value} onValueChange={setLanguage}>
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
