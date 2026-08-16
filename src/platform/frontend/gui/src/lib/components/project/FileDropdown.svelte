<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
    import * as m from '$lib/paraglide/messages.js';

    /**
     * Properties for the FileDropdown component.
     */
    interface FileProps {
        /**
         * Indicates whether there are unsaved changes in the current project.
         */
        unsavedChanges: boolean;
        /**
         * Callback fired when creating a new project is requested.
         */
        onNewProject: () => void;
        /**
         * Callback fired when saving the project is requested.
         */
        onSaveProject: () => void;
        /**
         * Callback fired when loading an existing project is requested.
         */
        onLoadProject: () => void;
    }
    let data: FileProps = $props();

    let showOverwritingDialog = $state(false);

    function handleNewProject() {
        if (data.unsavedChanges) {
            showOverwritingDialog = true;
        } else {
            data.onNewProject();
        }
    }
</script>

<DropdownMenu.Root>
    <DropdownMenu.Trigger>
        {#snippet child({ props })}
            <Button {...props} variant="outline">{m['file_menu.trigger']()}</Button>
        {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content>
        <DropdownMenu.Group>
            <DropdownMenu.Label>{m['file_menu.project_label']()}</DropdownMenu.Label>
            <DropdownMenu.Separator />
            <!-- <DropdownMenu.Item onSelect={handleNewProject}>Create New Project</DropdownMenu.Item> -->
            <DropdownMenu.Item onSelect={data.onSaveProject}>{m['file_menu.save']()}</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={data.onLoadProject}>{m['file_menu.load']()}</DropdownMenu.Item>
        </DropdownMenu.Group>
    </DropdownMenu.Content>
</DropdownMenu.Root>

<Dialog.Root bind:open={showOverwritingDialog}>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>{m['file_menu.warning_title']()}</Dialog.Title>
            <Dialog.Description>{m['file_menu.warning_description']()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'outline' })}>{m['file_menu.cancel']()}</Dialog.Close>
            <Button variant="destructive" type="submit">{m['file_menu.create']()}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
