import { defineExtension, type ExtensionContext } from '@ardublocks/extensions/sdk';
import { activate as blockActivate, io as blocks } from './blocks';
import { io as generator } from './generator';
import { ioToolbox as toolbox } from './toolbox';

//DISCUSSION: Should we add things like shift out, tone, pulseIn, ... (advanced IO)?
// FUTURE: add pin usage, some way to track it?
// FUTURE: add new blocks for defining pins (e.g. #define <pinName> <pinNumber>), use instead of pin number in io operations. Is here the best place for these defining blocks?

const activate = (ctx: ExtensionContext) => {
    blockActivate(ctx);
};

export default defineExtension({
    contributes: {
        blocks,
        toolbox,
        generator: {
            arduino: generator
        }
    },
    activate
});
