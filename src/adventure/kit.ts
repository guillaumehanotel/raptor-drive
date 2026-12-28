import type { Arena } from '../labs/contract';
import { Foes } from './foes';
import { Quarry } from './foes/quarry';
import { Health } from './health';
import { Agility } from './move/agility';
import { Recall } from './move/recall';
import { Belt, Carry, Climb, Grapple, Quills, Winch } from './tools';
import { Things } from './world/things';

export interface KitOptions {
  /** What the revolver aims at: the one given to the Stage. Without it he has no revolver. */
  quarry?: Quarry | null;
  /** 0..1, how wet the ground is where he takes root. */
  damp?: (x: number, z: number) => number;
  /** Creatures that will be met there (their files are loaded here). */
  foes?: string[];
}
export interface Kit {
  arena: Arena;
  belt: Belt;
  grapple: Grapple;
  winch: Winch;
  carry: Carry;
  climb: Climb;
  quills: Quills;
  health: Health;
  agility: Agility;
  recall: Recall;
  things: Things;
  foes: Foes | null;
}

/** Everything Pete can do on foot, in an arena: one call for a town, a lab or the game. */
export async function outfit(arena: Arena, { quarry = null, damp, foes: kinds = [] }: KitOptions = {}): Promise<Kit> {
  const belt = new Belt(arena, quarry), grapple = new Grapple(belt), winch = new Winch(belt), carry = new Carry(belt), climb = new Climb(arena), quills = new Quills(belt);
  arena.controls.fluid = true;
  const health = new Health(arena, { damp }), agility = new Agility(arena), recall = new Recall(arena), things = new Things(arena, { belt, carry, winch, health });
  const foes = quarry && kinds.length ? await Foes.load(arena, quarry, health, kinds) : null;
  if (foes) {
    things.strike = foes.strike;
    quills.bite = foes.bite;
    // He falls: they go home. He comes back near, and not among them.
    const before = health.onDown;
    health.onDown = () => { before(); foes.calm(); };
    health.near = (at) => foes.all.every((one) => one.mood === 'down' || one.home.distanceTo(at) > 12);
  }
  return { arena, belt, grapple, winch, carry, climb, quills, health, agility, recall, things, foes };
}
