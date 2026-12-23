import type { EventKind } from '../types';
import { ACCIDENTS } from './accidents';
import { TRAINS } from './trains';
import { TRAFFIC } from './traffic';
import { SKIES } from './air';
import { FAUNA } from './fauna';
import { FLYERS, HEAVENS } from './sky';
import { NIGHT } from './night';
import { MICRO } from './micro';

import { GEOLOGY } from './geology';
import { CHAINS } from './chains';
import { MYSTERIES } from './mysteries';
import { STORMS } from './storms';
import { HORDES, URUKS } from './hordes';

export const KINDS = new Map<string, EventKind>([...MICRO, ...SKIES, ...FAUNA, ...FLYERS, ...HEAVENS, ...NIGHT, ...ACCIDENTS, ...TRAINS, ...TRAFFIC, ...HORDES, ...URUKS, ...GEOLOGY, ...STORMS, ...CHAINS, ...MYSTERIES].map((kind) => [kind.type, kind]));
