<script lang="ts">
import type { FrontendExtensionMetadata } from '@ardublocks/extensions/frontend';
import { installExtension, uninstallExtension } from '#lib/api/clients.js';

const InstallStates = {
    INSTALLED: 0,
    UNINSTALLED: 1
} as const;

const { extension }: { extension: FrontendExtensionMetadata } = $props();

let installState = $state<number>(InstallStates.UNINSTALLED);

const install = async () => {
    await installExtension(extension.manifest.id);
    installState = InstallStates.INSTALLED;
};

const uninstall = async () => {
    await uninstallExtension(extension.manifest.id);
    installState = InstallStates.UNINSTALLED;
};

const handleClick = () => {
    if (installState === InstallStates.UNINSTALLED) {
        return install();
    }
    return uninstall();
};
</script>

<button onclick={handleClick}>
    {installState === InstallStates.UNINSTALLED ? 'Install' : 'Uninstall'}
</button>
