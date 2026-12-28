/**
 * The Adventure mode on foot, piece by piece. One line for each thing a town may want; metres, seconds, headings as in src/labs/contract.ts.
 *
 *   const quarry = new Quarry();                                             // before the arena: what the revolver sees
 *   const stage = await Stage.open({ …, armed: true, foes: quarry.zombies });
 *   const kit = await outfit(stage, { quarry, damp, foes: ['leek', 'corn'] }); // tools, water, dodge, whistle, objects, creatures
 *
 *   hook(kit.belt, at, { reach?, perch?, ready? }, follow?)   a ring to hang from; `perch`: he is pulled up and put down there; `follow`: an Object3D that moves
 *   hookable(kit.belt, object, look?, moves?)                 every part of a model whose name holds hook, ring, beam, crochet, anneau or poutre
 *   awning(stage, { at, w, d, heading, tilt, colors, bare?, power? })   a taut cloth: he bounces, higher with the jump held; so do tyres and crates
 *   vent(stage, { at, radius, height, lift })                 warm air: the poncho climbs in it. `.on = false` shuts it
 *   kit.things.add(kind, at, yaw?, { name?, to?, onBreak? })  'crate' 'chest' 'jar' 'barrel' 'powder' 'tyre': pushed, carried, thrown, tied, stood upon; `reset(thing)`
 *   kit.things.blast(at, reach?)                              a blast that throws everything, lights the powder and works the switches
 *   switchAt(kit, { at, heading, high, onSwitch, again?, by?, label? })  a disc: a bullet, a spine, a thrown object, a pull of the lasso or his hand turn it
 *   hungLoad(kit, { from, long, half, onFall, onLand })       a net of crates over somebody; its rope is shot or pulled
 *   new FoldingBridge(stage, { from, to, wide, onOpen })      `.unfold()`; give its `deck` to `ground.decks`, the wheels need it
 *   kit.recall.road({ points, open?, garage?, through? })     the vehicle comes by itself along it when he whistles
 *   kit.foes.add(kind, at, { heading, size })                 a creature that keeps the place; `onClear`, `reset()`, `calm()`
 *   kit.health.well({ at, radius, rate })                     where he drinks; `home` / `near` decide where he comes back
 *   kit.winch.hitch(…), new Valve(…), new Lever(…)            see src/adventure/tools/index.ts
 *   limitBoost(stage, settingsOf('toy'))                      the short boost, filled by jumps, drifts, close passes, rough ground
 *
 * None of them loads anything in the free mode. The mapping of the commands is in docs/aventure/v17/a-pied.md.
 */
export * from './tools';
export { Health, HEALTH, type Harm, type Well } from './health';
export { limitBoost, settingsOf, STYLES, StoryBoost, type BoostSettings, type Style } from './boost';
export { Quarry, type Game } from './foes/quarry';
export { Foes, FOES, Creature } from './foes';
export { Agility, AGILITY } from './move/agility';
export { Recall, type Road } from './move/recall';
export { hook, hookable, type HookLook } from './world/hook';
export { awning, AWNING, type Awning, type AwningPlan } from './world/awning';
export { vent, type Vent, type VentPlan } from './world/vent';
export { Things, THINGS, BLAST, type Thing, type ThingKind } from './world/things';
export { switchAt, type Switch, type SwitchPlan } from './world/switch';
export { hungLoad, type HungLoad, type LoadPlan } from './world/load';
export { FoldingBridge, type BridgePlan } from './world/bridge';
export { outfit, type Kit, type KitOptions } from './kit';
