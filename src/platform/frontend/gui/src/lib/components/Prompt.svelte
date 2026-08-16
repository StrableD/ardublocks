<script lang="ts">
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import * as Dialog from '$lib/components/ui/dialog/index.js';
    import { Input } from '$lib/components/ui/input/index.js';
    import * as m from '$lib/paraglide/messages.js';

    let open = $state(false);
    let promptMessage = $state('');
    let onResultEvent: ((result: string | null) => void) | undefined = undefined;

    let value = $state('');

    /**
     * Opens the prompt dialog with a specified message and default value.
     * @param message - The message to display to the user.
     * @param defaultValue - The initial value populated in the input field.
     * @param onResult - Callback executed with the user's input string, or null if cancelled.
     */
    export function showPrompt(message: string, defaultValue: string, onResult: (result: string | null) => void) {
        console.log('showPrompt called with message:', message, 'defaultValue:', defaultValue);
        promptMessage = message;
        value = defaultValue;
        onResultEvent = onResult;
        open = true;
    }

    function handleSubmit(event?: Event) {
        event?.preventDefault();
        if (!open) return;
        const callback = onResultEvent;
        const res = value;
        onResultEvent = undefined;
        open = false;
        callback?.(res);
    }

    function handleCancel() {
        if (!open) return;
        const callback = onResultEvent;
        onResultEvent = undefined;
        open = false;
        callback?.(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
        if (event.key === 'Enter') {
            event.preventDefault();
            handleSubmit();
        }
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="sm:max-w-[425px]" onEscapeKeydown={handleCancel} onInteractOutside={handleCancel}>
        <form onsubmit={handleSubmit} class="grid gap-4">
            <Dialog.Header>
                <Dialog.Title>{promptMessage}</Dialog.Title>
            </Dialog.Header>
            <div class="grid gap-4">
                <div class="grid gap-3">
                    <Input bind:value={value} id="prompt-input" name="promptInput" onkeydown={handleKeyDown} autofocus />
                </div>
            </div>
            <Dialog.Footer>
                <Dialog.Close type="button" onclick={handleCancel} class={buttonVariants({ variant: 'outline' })}>
                    {m['prompt.cancel']()}
                </Dialog.Close>
                <Button type="submit">{m['prompt.ok']()}</Button>
            </Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>
