/**
 * @fileoverview Loader for core Blockly localized message tables.
 */

import * as Blockly from 'blockly';
import * as En from 'blockly/msg/en';
import * as De from 'blockly/msg/de';

const localeMap: Record<string, unknown> = {
    en: En,
    de: De
};

/**
 * Applies core Blockly localization messages to the active Blockly instance.
 *
 * @param locale - Target locale tag (e.g. 'en', 'de').
 * @param blocklyInstance - Optional target Blockly instance (defaults to global Blockly).
 */
export function loadBlocklyLocale(locale: string, blocklyInstance: typeof Blockly = Blockly) {
    const raw = localeMap[locale] || localeMap.en;
    const messages = (raw && typeof raw === 'object' && 'default' in raw) ? (raw as any).default : raw;

    if (messages) {
        if (typeof blocklyInstance.setLocale === 'function') {
            blocklyInstance.setLocale(messages);
        } else if (blocklyInstance.Msg) {
            Object.assign(blocklyInstance.Msg, messages);
        }
    }
}
