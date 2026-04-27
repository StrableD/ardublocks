import { CodeGenerator } from 'blockly';
import { arduinoGenerator, Order as ArduinoOrder } from './arduino';
import { GeneratorRegistry } from '@/features/generators';

export type GuiCodeGenerator = Pick<CodeGenerator, 'workspaceToCode'>;

type EnumValue<E> = E[keyof E & string];
export const Generators = {
    Arduino: arduinoGenerator
} satisfies Record<string, GuiCodeGenerator>;

let initialized = false;

/**
 * Registers application-owned base generators once.
 */
export function ensureBaseGeneratorsInitialized(): void {
    if (initialized) {
        return;
    }

    GeneratorRegistry.getInstance().registerLanguage('arduino', {
        clearBlockHandlers: () => arduinoGenerator.clearForBlockHandlers(),
        registerBlockHandlers: handlers => arduinoGenerator.registerForBlockHandlers(handlers)
    });

    initialized = true;
}

export const GeneratorOrder = {
    Arduino: ArduinoOrder
} as const;
export type GeneratorOrder<K extends keyof typeof GeneratorOrder> = EnumValue<(typeof GeneratorOrder)[K]>;
