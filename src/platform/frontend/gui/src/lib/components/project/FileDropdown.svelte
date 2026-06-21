<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';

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
            <Button {...props} variant="outline">File</Button>
        {/snippet}
    </DropdownMenu.Trigger>
    <DropdownMenu.Content>
        <DropdownMenu.Group>
            <DropdownMenu.Label>Project</DropdownMenu.Label>
            <DropdownMenu.Separator />
            <!-- <DropdownMenu.Item onSelect={handleNewProject}>Create New Project</DropdownMenu.Item> -->
            <DropdownMenu.Item onSelect={data.onSaveProject}>Save Project to computer</DropdownMenu.Item>
            <DropdownMenu.Item onSelect={data.onLoadProject}>Load project from computer</DropdownMenu.Item>
        </DropdownMenu.Group>
    </DropdownMenu.Content>
</DropdownMenu.Root>

<Dialog.Root bind:open={showOverwritingDialog}>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>Warning</Dialog.Title>
            <Dialog.Description>You already have a project open. Creating a new one will overwrite all unsaved changes</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Dialog.Close>
            <Button variant="destructive" type="submit">Create</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>
