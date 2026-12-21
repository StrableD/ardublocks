<script lang="ts">
import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
import type { ComponentProps } from 'svelte';
import { cn, type WithoutChild, type WithoutChildrenOrChild } from '#lib/utils.js';
import AlertDialogOverlay from './alert-dialog-overlay.svelte';
import AlertDialogPortal from './alert-dialog-portal.svelte';

let {
    ref = $bindable(null),
    class: className,
    size = 'default',
    portalProps,
    ...restProps
}: WithoutChild<AlertDialogPrimitive.ContentProps> & {
    size?: 'default' | 'sm';
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof AlertDialogPortal>>;
} = $props();
</script>

<AlertDialogPortal {...portalProps}>
	<AlertDialogOverlay />
	<div class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
		<AlertDialogPrimitive.Content
			bind:ref
			data-slot="alert-dialog-content"
			data-size={size}
			class={cn(
				"data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 bg-popover text-popover-foreground ring-foreground/10 group/alert-dialog-content pointer-events-auto relative grid max-h-full w-full gap-4 overflow-y-auto rounded-none p-4 ring-1 duration-100 outline-none data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm",
				className
			)}
			{...restProps}
		/>
	</div>
</AlertDialogPortal>
