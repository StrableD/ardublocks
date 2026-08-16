<!--
  @component
  CreateNewProject
  
  Dialog modal prompting the user for project initialization parameters when creating a fresh project.
-->
<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
    import { Input } from '$lib/components/ui/input/index.js';
    import * as Field from '$lib/components/ui/field/index.js';
    import * as m from '$lib/paraglide/messages.js';

    /**
     * Properties accepted by the CreateNewProject dialog component.
     */
    interface NewDialogProps {
      /** Callback invoked when a new project creation is confirmed. */
      onNewProject: () => void;
      /** Callback invoked to save the current project. */
      onSaveProject: () => void;
      /** Callback invoked to load an existing project file. */
      onLoadProject: () => void;
    }
    let data: NewDialogProps = $props();

    let open = $state(true);
</script>


<Dialog.Root bind:open>
    <Dialog.Content class="sm:max-w-[425px]">
        <Dialog.Header>
            <Dialog.Title>{m['create_new_project.title']()}</Dialog.Title>
            <Dialog.Description>{m['create_new_project.desc']()}</Dialog.Description>
        </Dialog.Header>
        <Field.Group class="pb-3">
            <Field.Field>
                <Field.Label for="filename">{m['create_new_project.name_label']()}</Field.Label>
                <Input id="filename" name="filename" placeholder={m['create_new_project.name_placeholder']()} />
            </Field.Field>
        </Field.Group>
        <Dialog.Footer>
            <Dialog.Close class={buttonVariants({ variant: 'outline' })}>{m['prompt.cancel']()}</Dialog.Close>
            <Button type="submit">{m['create_new_project.create_button']()}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>