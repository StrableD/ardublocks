/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from 'blockly';
import { eventToolbox } from './common/events/toolbox';
import { proceduresToolbox, registerProcedureToolbox } from './common/procedures/toolbox';
import { ioToolbox } from './arduino/io/toolbox';
import { logicToolbox } from './common/logic/toolbox';
import { loopsToolbox } from './common/loops/toolbox';
import { mathToolbox } from './common/math/toolbox';
import { textToolbox } from './common/text/toolbox';
import { listsToolbox } from './common/lists/toolbox';
import { variablesToolbox } from './common/variables/toolbox';

/*
This toolbox contains nearly every single built-in block that Blockly offers.
You probably don't need every single block, and should consider either rewriting
your toolbox from scratch, or carefully choosing whether you need each block
listed here.
*/

const separator = {
    kind: 'sep'
};

export const toolbox = {
    kind: 'categoryToolbox',
    contents: [
        eventToolbox, //
        logicToolbox, //
        loopsToolbox, //
        mathToolbox, //
        textToolbox, //
        listsToolbox, //
        separator, //
        variablesToolbox, //
        proceduresToolbox //
    ]
};

const toolboxAddidtionForLanguage = {
    arduino: [ioToolbox]
};

export const registerToolbox = function (workspace: Blockly.WorkspaceSvg, language?: string) {
    registerProcedureToolbox(workspace);
    if (language && language in toolboxAddidtionForLanguage) {
        const additionalToolbox = toolboxAddidtionForLanguage[language as keyof typeof toolboxAddidtionForLanguage];
        const newContents = [...toolbox.contents, ...(additionalToolbox)];
        const newToolbox = {
            ...toolbox,
            contents: newContents
        };
        workspace.updateToolbox(newToolbox);
    }
};
