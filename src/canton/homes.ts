import * as THREE from 'three';
import type { Belt } from '../adventure/tools';
import { buildGarage } from '../garage';
import { loadRealm } from '../realm';
import { Relay } from '../relay';
import type { Action } from '../labs/actions';
import type { Stage } from '../labs/stage';
import type { Kit, Near } from './sites';

/** The garage of Pete: its door, its lift, its map. */
export async function home({ stage, site, canton, frame }: Kit): Promise<Near> {
  await frame();
  const garage = buildGarage(stage, { at: site.at, heading: site.heading, realm: loadRealm().catch(() => null), open: true, ground: (x, z) => canton.country.land.height(x, z) });
  // (Its light takes some seconds to be worked out, in a thread: it comes over the walls once it is there.)
  void garage.ready;
  return { dispose: () => garage.dispose() };
}

/** Les Trois-Gouttes: dry until somebody brings its water back. Its work is kept, and the sand goes down on the land too. */
export async function threeDrops({ stage, canton, mason, gear, memory, frame }: Kit): Promise<Near> {
  const { country: { land, crew }, ground } = canton;
  if (!gear) throw new Error('Les Trois-Gouttes ne se bâtissent pas sans les outils de Pete');
  const at = new THREE.Vector3(land.court.at.x, land.court.at.y, land.court.at.z), { heading } = land.court, walls = await mason.walls('relay', at, heading, 0.1);
  await frame();
  // It was written for a story it never leaves: what it hangs on the hands and on the belt of Pete is noted, to be taken back.
  const actions: Action[] = [], aims: Parameters<Belt['aim']>[0][] = [], { belt } = gear;
  const arena: Stage = Object.create(stage, { actions: { value: Object.create(stage.actions, { add: { value: (one: Action) => { actions.push(one); return stage.actions.add(one); } } }) } });
  const own: Belt = Object.create(belt, { aim: { value: (one: Parameters<Belt['aim']>[0]) => { aims.push(one); return belt.aim(one); } } });
  let made: Relay | null = null;
  const relay = made = new Relay(arena, {
    site: { at, heading }, walls, ...gear, belt: own, key: 'jpl-canton-relay',
    refresh: (x, z, radius) => { const relay = made; if (!relay) return; land.sand = relay.sand; crew.tell({ kind: 'sand', sand: relay.sand }); ground.refresh(x, z, radius); },
    onChange: (state) => memory.set('state', state),
  });
  if (relay.sand !== land.sand) { land.sand = relay.sand; crew.tell({ kind: 'sand', sand: relay.sand }); ground.refresh(land.court.at.x, land.court.at.z, 64); }
  await relay.bake();
  return { dispose: () => { gear.objective?.set(''); for (const one of actions) stage.actions.remove(one); for (const one of aims) belt.forget(one); stage.remove(relay); } };
}
