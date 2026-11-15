import { describe, it, expect, beforeEach } from 'vitest';
import * as Blockly from 'blockly';
import { loadBlocklyLocale } from './blocklyLocale';

describe('Blockly Locale Loader', () => {
    it('loads English core Blockly messages', () => {
        loadBlocklyLocale('en', Blockly);

        expect(Blockly.Msg['LOGIC_BOOLEAN_TRUE']).toBe('true');
        expect(Blockly.Msg['CONTROLS_IF_MSG_IF']).toBe('if');
    });

    it('loads German core Blockly messages', () => {
        loadBlocklyLocale('de', Blockly);

        expect(Blockly.Msg['LOGIC_BOOLEAN_TRUE']).toBe('wahr');
        expect(Blockly.Msg['CONTROLS_IF_MSG_IF']).toBe('falls');
    });

    it('falls back to English when unknown locale is specified', () => {
        loadBlocklyLocale('xx', Blockly);

        expect(Blockly.Msg['LOGIC_BOOLEAN_TRUE']).toBe('true');
    });

    it('preserves existing extension message keys in Blockly.Msg when switching locales', () => {
        Blockly.Msg['CUSTOM_SERVO_KEY'] = 'Custom Servo Label';
        loadBlocklyLocale('de', Blockly);

        expect(Blockly.Msg['CUSTOM_SERVO_KEY']).toBe('Custom Servo Label');
        expect(Blockly.Msg['LOGIC_BOOLEAN_TRUE']).toBe('wahr');
    });
});
