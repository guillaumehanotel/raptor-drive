import * as THREE from 'three';
import type { Belt } from '../adventure/tools';
import { Relay } from '../relay';
import type { Action } from '../labs/actions';
import type { Stage } from '../labs/stage';
import { memoryOf } from '../stories/tale';
import type { Kit, Near } from './sites';
import { warm } from './warm';

/** Les Trois-Gouttes: dry until somebody brings its water back. Its work is kept, and the sand goes down on the land too. */
export async function threeDrops({ stage, canton, mason, gear, memory, frame }: Kit): Promise<Near & { relay: Relay }> {
  const { country: { land, crew }, ground } = canton;
  if (!gear) throw new Error('Les Trois-Gouttes ne se bâtissent pas sans les outils de Pete');
  const at = new THREE.Vector3(land.court.at.x, land.court.at.y, land.court.at.z), { heading } = land.court, walls = await mason.walls('relay', at, heading, 0.1);
  await frame();
  // It was written for a story it never leaves: what it hangs on the hands and on the belt of Pete is noted, to be taken back.
  const actions: Action[] = [], aims: Parameters<Belt['aim']>[0][] = [], { belt } = gear;
  // What it draws stays aside, unseen, until the card knows its programs: each of them held an image for more than a second.
  const held = new THREE.Group();
  held.visible = false;
  stage.scene.add(held);
  const arena: Stage = Object.create(stage, { scene: { value: held }, actions: { value: Object.create(stage.actions, { add: { value: (one: Action) => { actions.push(one); return stage.actions.add(one); } } }) } });
  const own: Belt = Object.create(belt, { aim: { value: (one: Parameters<Belt['aim']>[0]) => { aims.push(one); return belt.aim(one); } } });
  let made: Relay | null = null;
  const relay = made = new Relay(arena, {
    site: { at, heading }, walls, ...gear, belt: own, key: 'jpl-canton-relay', foot: true, memory: gear.talk && memoryOf(gear.talk, stage),
    refresh: (x, z, radius) => { const relay = made; if (!relay) return; land.sand = relay.sand; crew.tell({ kind: 'sand', sand: relay.sand }); ground.refresh(x, z, radius); },
    onChange: (state) => memory.set('state', state),
    lane: (x) => { const sin = Math.sin(heading), cos = Math.cos(heading); let z = 25; for (let k = 0; k < 3; k++) { const road = land.roads.nearest(at.x + x * cos + z * sin, at.z - x * sin + z * cos), dx = road.x - at.x, dz = road.z - at.z; z = dx * sin + dz * cos; } return z; },
  });
  if (relay.sand !== land.sand) { land.sand = relay.sand; crew.tell({ kind: 'sand', sand: relay.sand }); ground.refresh(land.court.at.x, land.court.at.z, 64); }
  await relay.bake();
  await warm(stage, held, frame, () => false);
  held.visible = true;
  return { relay, dispose: () => { gear.objective?.set(''); for (const one of actions) stage.actions.remove(one); for (const one of aims) belt.forget(one); stage.remove(relay); held.removeFromParent(); } };
}
