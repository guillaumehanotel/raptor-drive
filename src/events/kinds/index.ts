import type { EventKind } from '../types';
import { SKIES } from './air';
import { FAUNA } from './fauna';
import { MICRO } from './micro';

export const KINDS = new Map<string, EventKind>([...MICRO, ...SKIES, ...FAUNA].map((kind) => [kind.type, kind]));
