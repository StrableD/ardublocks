<!--
  @component
  LanguageSelect
  
  Dropdown selector allowing users to switch the UI localization language,
  updating the Paraglide i18n runtime and persisting the preference to app settings.
-->
<script lang="ts">
    import * as Select from '$lib/components/ui/select/index.js';
    import { settings } from '$lib/settings.svelte';
    import { setLocale, locales } from '$lib/paraglide/runtime';

    type SupportedLocale = (typeof locales)[number];

    /**
     * Properties accepted by the LanguageSelect component.
     */
    let { id }: { id?: string } = $props();

    /** Supported interface language options. */
    const languages = [
        { value: 'en', label: 'English' },
        { value: 'de', label: 'Deutsch' }
    ];

    const value = $derived(settings.value.language);

    /**
     * Updates the current application locale and persists it in settings.
     *
     * @param newLanguage - The selected language tag (e.g. 'en', 'de').
     */
    async function setLanguage(newLanguage: string) {
        settings.value.language = newLanguage;
        setLocale(newLanguage as SupportedLocale, { reload: false });
        try {
            const { BlockGui } = await import('$lib/controller/BlockGui');
            const gui = BlockGui.getInstance();
            if (gui) {
                gui.setLocale(newLanguage);
            }
        } catch {
            // BlockGui might not be initialized yet
        }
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
