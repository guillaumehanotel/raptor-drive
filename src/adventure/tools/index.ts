/**
 * The tools of Pete, written against `Arena` (src/labs/contract.ts): the same ones in the labs and in the real places.
 *
 *   const belt = new Belt(arena);                    // the trigger, what it would catch, the mark over it
 *   const grapple = new Grapple(belt);
 *   belt.aim({ kind: 'anchor', at });                // a ring; `at` may move, `body` + `local` follow a body
 *   belt.aim({ kind: 'anchor', at, perch });         // a ring at the edge of a roof: he is pulled up and put down at `perch`
 *   const winch = new Winch(belt);
 *   winch.hitch({ kind: 'loose', at, body, local, name: 'à la caisse' }); // the lasso takes it, the key ties and unties; `drum`: a motor winds the cable
 *   const carry = new Carry(belt);                   // keeps the trigger while his arms are full: it throws
 *   carry.add({ body, half });
 *   const quills = new Quills(belt);                 // spines; `quills.hard.add(collider.handle)`: metal that sends them back
 *   quills.mark({ at, radius, struck: (way, bounces) => … });
 *   new Climb(arena); new Valve(arena, wheel, at, (open) => …); new Lever(arena, stick, at, label, (on) => …); inspect(arena, at, text);
 *
 * Something heavy that the vehicle has to drag, a tank lying on its side for example (dynamic body, 700 kg, friction about 0.5):
 *   // The drum of the vehicle, once per place. `extent` is in the frame of the chassis.
 *   const { max, min } = arena.vehicle.extent;
 *   winch.hitch({ kind: 'loose', at: new Vector3(), body: arena.vehicle.chassis, local: new Vector3(0, min.y + 0.62, max.z + 0.02), collider: arena.vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
 *   // The tank: where the hook goes, in the frame of its body. `grasp`: m from his feet where the key ties; two hitches on one body are fine.
 *   const hook = winch.hitch({ kind: 'loose', at: new Vector3(), body: tank, local: new Vector3(0, 0, 1.6), name: 'à la citerne', grasp: 2.5 });
 *   // Played: E at the bumper takes the cable, E at the tank ties it, E held at the bumper or at the wheel winds it. Driving away pulls as well.
 *   // How far it went: compare `tank.translation()` with where it began, in `after`. Once in place: `winch.unhitch(hook)`, then `tank.setBodyType(Fixed)`.
 * `at` is written by the winch, never by the place. The motor pulls WINCH.motor N at most: mass × 14 × friction has to stay well under it.
 * A body that is disabled (too far, carried) lets its rope go. `pulled(force, way)` tells the place how hard it is pulled, even on a fixed body.
 *
 * Every number that decides how they feel is in GRAPPLE, WINCH, CARRY, QUILLS…, which a panel may write to. `tool.on = false` puts one away.
 */
export { Belt, place, type Kind, type Target, type Tool } from './belt';
export { Carry, CARRY, type Load } from './carry';
export { Climb, CLIMB } from './climb';
export { Grapple, GRAPPLE } from './grapple';
export { Quills, QUILLS, type Mark } from './quills';
export { RopeLine } from './line';
export { Winch, WINCH, type Hitch, type Tie } from './winch';
export { inspect, Lever, Valve } from './works';
