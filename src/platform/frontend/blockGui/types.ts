import { CodeGenerator, CodingLanguage } from '@/features';
import * as Blockly from 'blockly';

export type GuiCodeGenerator = Pick<CodeGenerator, 'workspaceToCode'>;

export type Callbacks = {
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

export type BlockGuiOptions = Blockly.BlocklyOptions &
    Partial<Callbacks> & {
        language?: CodingLanguage;
    };
