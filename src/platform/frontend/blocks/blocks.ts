import * as Blockly from 'blockly/core';
import { FrontendExtensionRuntime } from '@/features/extensions/frontend';
import { ensureBaseGeneratorsInitialized } from './generators';

export function defineBlocks(language?: string) {
    const activeLanguage = language || 'arduino';
    ensureBaseGeneratorsInitialized();

    const runtime = FrontendExtensionRuntime.getInstance();
    runtime.applyLanguageGenerators(activeLanguage);
    const blocks = runtime.getBlockDefinitions(activeLanguage);

    Blockly.common.defineBlocks(blocks);
}
