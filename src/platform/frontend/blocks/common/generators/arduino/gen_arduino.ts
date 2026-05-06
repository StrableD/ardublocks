import { events } from '../../../../../../extensions/builtin/events/generator';
import { lists } from './lists';
import { logic } from './logic';
import { loops } from './loops';
import { math } from './math';
import { procedures } from './procedures';
import { text } from './text';
import { variables } from './variables';
import { variablesDynamic } from './variables_dynamic';

export const forBlock = Object.create(null);

Object.assign(forBlock, events);
Object.assign(forBlock, lists);
Object.assign(forBlock, logic);
Object.assign(forBlock, loops);
Object.assign(forBlock, math);
Object.assign(forBlock, procedures);
Object.assign(forBlock, text);
Object.assign(forBlock, variables);
Object.assign(forBlock, variablesDynamic);
