import {events} from './events';
import { logic } from './logic';
import { math } from './math';


export const forBlock = Object.create(null);

// Events
Object.assign(forBlock, events);

// Control structures
Object.assign(forBlock, logic);

// Math
Object.assign(forBlock, math);