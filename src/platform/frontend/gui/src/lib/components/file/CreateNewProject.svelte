<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
    import { Input } from '$lib/components/ui/input/index.js';
    import * as Field from '$lib/components/ui/field/index.js';

    interface NewDialogProps {
      onNewProject: () => void;
      onSaveProject: () => void;
      onLoadProject: () => void;
    }
    let data: NewDialogProps = $props();

    let open = $state(true);
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>Create New Project</Dialog.Title>
            <Dialog.Description>What should your new project be called?</Dialog.Description>
        </Dialog.Header>
        <Field.Group class="pb-3">
            <Field.Field>
                <Field.Label for="filename">Project Name</Field.Label>
                <Input id="filename" name="filename" placeholder="Project Name" />
            </Field.Field>
        </Field.Group>
        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Dialog.Close>
            <Button type="submit">Create</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>