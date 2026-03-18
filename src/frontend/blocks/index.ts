import { GuiCodeGenerator } from './generators';
import { arduinoGenerator, Order as ArduinoOrder } from './generators/arduino';
import { BlockGui } from './gui';
import { Names } from './names';

export { Names };

type EnumValue<E> = E[keyof E & string];
export const Generators = {
    Arduino: arduinoGenerator
} satisfies Record<string, GuiCodeGenerator>;

export const GeneratorOrder = {
    Arduino: ArduinoOrder
} as const;
export type GeneratorOrder<K extends keyof typeof GeneratorOrder> = EnumValue<(typeof GeneratorOrder)[K]>;

export { BlockGui };
