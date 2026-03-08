/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as Blockly from 'blockly';
import { eventToolbox } from './blocks/common/events/toolbox';
import { proceduresToolbox, registerProcedureToolbox } from './blocks/common/procedures/toolbox';
import { ioToolbox } from './blocks/arduino/io/toolbox';
import { logicToolbox } from './blocks/common/logic/toolbox';
import { loopsToolbox } from './blocks/common/loops/toolbox';
import { mathToolbox } from './blocks/common/math/toolbox';
import { textToolbox } from './blocks/common/text/toolbox';
import { listsToolbox } from './blocks/common/lists/toolbox';
import { variablesToolbox } from './blocks/common/variables/toolbox';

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
        proceduresToolbox, //
        separator, //
        ioToolbox
    ]
};

export const registerToolbox = function (workspace: Blockly.WorkspaceSvg) {
    registerProcedureToolbox(workspace);
};
