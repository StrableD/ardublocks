import * as Blockly from 'blockly/core';
import { events } from "./common/events/blocks";
import { procedures } from './common/procedures/blocks';
import { io } from './arduino/io/blocks';

const blocks = Object.assign({}, events, procedures, io);

Blockly.common.defineBlocks(blocks);