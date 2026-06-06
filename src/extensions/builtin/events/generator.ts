import type { ArduinoGenerator } from '@/features/extensions/generators/builtin/arduino';
import { EventNames } from './names';
import type { Block } from 'blockly';

function doSetup(block: Block, generator: ArduinoGenerator) {
    const statements = generator.statementToCode(block, 'DO_SETUP');
    const code = `void setup() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['setup'] = generator.scrub_(block, code);
    return null;
}

function startLoop(block: Block, generator: ArduinoGenerator) {
    const statements = generator.statementToCode(block, 'LOOP_BODY');
    const code = `void loop() {\n${generator.prefixLines(statements, generator.INDENT)}}\n`;
    generator._customFunctions['loop'] = generator.scrub_(block, code);
    return null;
}

export const events = {
    [EventNames.SETUP.toString()]: doSetup,
    [EventNames.LOOP.toString()]: startLoop
};
