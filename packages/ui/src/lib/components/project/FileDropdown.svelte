<!--
  @component
  FileDropdown
  
  Top-level file menu dropdown providing options to create a new project, save the workspace to disk,
  or load an existing project file, with overwrite warnings for unsaved changes.
-->
<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
    import * as m from '$lib/paraglide/messages.js';

    /**
     * Properties accepted by the FileDropdown component.
     */
    interface FileProps {
        /** Indicates whether there are unsaved workspace modifications. */
        unsavedChanges: boolean;
        /** Callback invoked when a new project should be created. */
        onNewProject: () => void;
        /** Callback invoked when the user saves the project. */
        onSaveProject: () => void;
        /** Callback invoked when the user loads a project file. */
        onLoadProject: () => void;
    }
    let data: FileProps = $props();

    let showOverwritingDialog = $state(false);

    /**
     * Handles new project initiation, checking for unsaved changes before proceeding.
     */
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
            <!-- <DropdownMenu.Item onSelect={handleNewProject} onclick={handleNewProject}>Create New Project</DropdownMenu.Item> -->
            <DropdownMenu.Item onSelect={data.onSaveProject} onclick={data.onSaveProject}>{m['file_menu.save']()}</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={data.onLoadProject} onclick={data.onLoadProject}>{m['file_menu.load']()}</DropdownMenu.Item>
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
