import type { EventKind } from '../types';
import { SKIES } from './air';
import { MICRO } from './micro';

export const KINDS = new Map<string, EventKind>([...MICRO, ...SKIES].map((kind) => [kind.type, kind]));
