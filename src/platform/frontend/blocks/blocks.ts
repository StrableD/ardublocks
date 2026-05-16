import * as Blockly from 'blockly/core';
import { FrontendExtensionRuntime } from '@/features/extensions/frontend';

export function defineBlocks(language?: string) {
    const activeLanguage = language || 'arduino';

    const runtime = FrontendExtensionRuntime.getInstance();
    runtime.applyLanguageGenerators(activeLanguage);
    const blocks = runtime.getBlockDefinitions(activeLanguage);

    Blockly.common.defineBlocks(blocks);
}
