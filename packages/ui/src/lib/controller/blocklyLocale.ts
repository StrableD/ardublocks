/**
 * @fileoverview Loader for core Blockly localized message tables.
 */

import * as Blockly from 'blockly';
import * as De from 'blockly/msg/de';
import * as En from 'blockly/msg/en';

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
    const raw = localeMap[locale] ?? localeMap.en;
    const messages = (raw as { default?: Record<string, string> })?.default ?? (raw as Record<string, string>);

    if (messages && blocklyInstance.Msg) {
        Object.assign(blocklyInstance.Msg, messages);
    }
}
