<!--
  @component
  UnsupportedBrowserWarning
  
  Alert dialog displayed when the application detects that the browser environment does not support WebUSB / WebSerial,
  offering options to dismiss the warning or be reminded next time.
-->
<script lang="ts">
    import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
    import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
    import { TriangleAlert } from '@lucide/svelte';
    import * as m from '$lib/paraglide/messages.js';

    /**
     * Properties accepted by the UnsupportedBrowserWarning component.
     */
    interface DialogProps {
        /** Callback invoked when the user acknowledges the unsupported browser warning. */
        onUnderstood: () => void;
    }
    let data: DialogProps = $props();

    let open = $state(true);
</script>


<AlertDialog.Root bind:open>
    <AlertDialog.Content>
        <AlertDialog.Header class="flex flex-col items-center gap-4 text-center">
            <TriangleAlert class="h-12 w-12 text-red-600" />
            <div class="flex flex-col gap-2">
                <AlertDialog.Title class="text-lg font-semibold tracking-tight">{m['unsupported_browser.title']()}</AlertDialog.Title>

                <AlertDialog.Description class="text-sm text-muted-foreground">
                    {m['unsupported_browser.desc']()}
                </AlertDialog.Description>
            </div>
        </AlertDialog.Header>
        <AlertDialog.Footer>
            <AlertDialog.Cancel>{m['unsupported_browser.remind']()}</AlertDialog.Cancel>
            <Button type="submit" onclick={data.onUnderstood} >{m['unsupported_browser.understood']()}</Button>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
