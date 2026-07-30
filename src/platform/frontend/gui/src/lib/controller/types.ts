import type { CodingLanguage } from '@/features';
import * as Blockly from 'blockly';

export type Callbacks = {
    promptCallback: (message: string, defaultValue: string, callback: (result: string | null) => void) => void;
};

export type CodeListener = (code: string) => void;

export type BlockGuiOptions = Blockly.BlocklyOptions & {
    language?: CodingLanguage;
};

export type Theme = 'light' | 'dark';

export type WorkspaceState = Record<string, unknown>
