import { CodeGenerator } from 'blockly';
import { arduinoGenerator, Order as ArduinoOrder } from '../../../../features/generators/builtin/arduino';

export type GuiCodeGenerator = Pick<CodeGenerator, 'workspaceToCode'>;

type EnumValue<E> = E[keyof E & string];
export const Generators = {
    Arduino: arduinoGenerator
} satisfies Record<string, GuiCodeGenerator>;

export const GeneratorOrder = {
    Arduino: ArduinoOrder
} as const;
export type GeneratorOrder<K extends keyof typeof GeneratorOrder> = EnumValue<(typeof GeneratorOrder)[K]>;
