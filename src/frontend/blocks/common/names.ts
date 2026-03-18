import { EventNames } from './events/names';
import { ListsNames } from './lists/names';
import { LogicNames } from './logic/names';
import { LoopsNames } from './loops/names';
import { MathNames } from './math/names';
import { ProcedureNames } from './procedures/names';
import { TextNames } from './text/names';
import { VariablesNames } from './variables/names';

export default {
    Events: EventNames,
    Lists: ListsNames,
    Logic: LogicNames,
    Loops: LoopsNames,
    Math: MathNames,
    Text: TextNames,
    Procedures: ProcedureNames,
    Variables: VariablesNames
} as const;
