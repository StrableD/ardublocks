<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
    import * as m from '$lib/paraglide/messages.js';

    interface FileProps {
        unsavedChanges: boolean;
        onNewProject: () => void;
        onSaveProject: () => void;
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
            <Button {...props} variant="outline">{m.file_menu_trigger()}</Button>
        {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content>
        <DropdownMenu.Group>
            <DropdownMenu.Label>{m.file_menu_project_label()}</DropdownMenu.Label>
            <DropdownMenu.Separator />
            <!-- <DropdownMenu.Item onSelect={handleNewProject}>Create New Project</DropdownMenu.Item> -->
            <DropdownMenu.Item onSelect={data.onSaveProject}>{m.file_menu_save()}</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={data.onLoadProject}>{m.file_menu_load()}</DropdownMenu.Item>
        </DropdownMenu.Group>
    </DropdownMenu.Content>
</DropdownMenu.Root>

<Dialog.Root bind:open={showOverwritingDialog}>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>{m.file_menu_warning_title()}</Dialog.Title>
            <Dialog.Description>{m.file_menu_warning_description()}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'outline' })}>{m.file_menu_cancel()}</Dialog.Close>
            <Button variant="destructive" type="submit">{m.file_menu_create()}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
