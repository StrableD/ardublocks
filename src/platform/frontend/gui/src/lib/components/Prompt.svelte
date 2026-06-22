<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import { Input } from '$lib/components/ui/input/index.js';
    import * as m from '$lib/paraglide/messages.js';


	let open = $state(false);
    let promptMessage = $state('');
    let promptDefaultValue = $state('');
    let onResultEvent: ((test: string|null) => void) | undefined = undefined;

    let value = $state('');

    export function showPrompt(message: string, defaultValue: string, onResult: (test: string|null) => void) {
        promptMessage = message;
        promptDefaultValue = defaultValue;
        onResultEvent = onResult;
        open = true;
    }

    const handleSubmit = (event: Event) => {
        event.preventDefault();
        onResultEvent?.(value);
        open = false;
    };

    function handleCancel() {
        onResultEvent?.(null);
        open = false;
    }

</script>

<Dialog.Root bind:open>
    <form>
        <Dialog.Content class="sm:max-w-[425px]" onEscapeKeydown={handleCancel} onInteractOutside={handleCancel}>
            <Dialog.Header>
                <Dialog.Title>{promptMessage}</Dialog.Title>
                <!--<Dialog.Description>Make changes to your profile here. Click save when you&apos;re done.</Dialog.Description>-->
            </Dialog.Header>
            <div class="grid gap-4">
                <div class="grid gap-3">
                    <Input bind:value={value} id="name-1" name="name" defaultValue={promptDefaultValue} />
                </div>
            </div>
            <Dialog.Footer>
                <Dialog.Close type="button" class={buttonVariants({ variant: 'outline' })}>{m['prompt.cancel']()}</Dialog.Close>
                <Button type="submit" onclick={handleSubmit} >{m['prompt.ok']()}</Button>
            </Dialog.Footer>
        </Dialog.Content>
    </form>
</Dialog.Root>
