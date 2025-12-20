import { io } from './io';
import { time } from './time';

export const forBlock = Object.create(null);

Object.assign(forBlock, io);
Object.assign(forBlock, time);
