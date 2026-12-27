/**
 * The tools of Pete, written against `Arena` (src/labs/contract.ts): the same ones in the labs and in the real places.
 *
 *   const belt = new Belt(arena);                    // the trigger, what it would catch, the mark over it
 *   const grapple = new Grapple(belt);
 *   belt.aim({ kind: 'anchor', at });                // a ring; `at` may move, `body` + `local` follow a body
 *   belt.aim({ kind: 'anchor', at, perch });         // a ring at the edge of a roof: he is pulled up and put down at `perch`
 *
 * Every number that decides how they feel is in GRAPPLE, WINCH, CARRY, QUILLS…, which a panel may write to. `tool.on = false` puts one away.
 */
export { Belt, place, type Kind, type Target, type Tool } from './belt';
export { Climb, CLIMB } from './climb';
export { Grapple, GRAPPLE } from './grapple';
export { RopeLine } from './line';
