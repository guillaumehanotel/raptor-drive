import { outfit } from '../../adventure/kit';
import { Objective } from '../../adventure/objective';
import { Talk } from '../../adventure/talk';
import { Canton, CantonGround, openCountry } from '../../canton';
import { LOOKOUTS, PLACES, type Lookout } from '../../canton/plan';
import { Memory } from '../../canton/sites';
import { pace } from '../../architecture/pace';
import { roadY, roadZ, WAY as cliffWay } from '../../cliff/plan';
import { WAY as harbourWay } from '../../harbour/plan';
import { WAY } from '../../quarter/plan';
import * as THREE from 'three';
import { modeButtons, hourSlide } from '../common';
import { Stage, type Mode } from '../stage';
import { Panel } from '../ui';

/** Before the towns, on the road, looking at the way in: x, z, heading. In the gorge, where the town is seen at last, on the corniche: with its height. */
const GATES: Record<string, [x: number, z: number, heading: number, y?: number]> = { corolle: [-44.4, -330.4, 0.46], balcons: [1750 + 62, -3900 + roadZ(62), -Math.PI / 2, 76.05 + roadY(62)], 'port-a-sec': [5394.7, -2027, -2.9] };
const query = new URLSearchParams(location.search);
/** The first delivery goes on wherever it was left, unless the address asks for a point of the country. */
const told = ['first-delivery', 'step'].some((key) => query.has(key)) || !['place', 'x', 'z', 'heading', 'mode', 'hour', 'shots', 'bare', 'free'].some((key) => query.has(key));
export async function open(): Promise<void> {
  const country = await openCountry(), { land, crew, sheets } = country, home = PLACES.find(({ id }) => id === 'garage')!;
  const number = (key: string, value: number) => (query.has(key) ? Number(query.get(key)) : value);
  // In front of his door, his back to it: the way goes down to the plain.
  const start = { x: number('x', home.x + Math.sin(home.heading) * 15), z: number('z', home.z + Math.cos(home.heading) * 15), heading: number('heading', home.heading) }, hour = number('hour', 16.4), mode = (query.get('mode') ?? 'drive') as Mode;
  const { First } = told ? await import('../../stories/first/story') : { First: null }, step = query.get('step');
  const begun = First?.begin(step, { at: (id) => PLACES.find((one) => one.id === id)!, road: ({ x, z }) => land.roads.nearest(x, z) }) ?? null;
  // Asked for once: a page read again goes on from there.
  if (begun && step) { query.delete('step'); history.replaceState(null, '', `?${query}`.replace(/=(?=&|$)/g, '')); }
  const stage = await Stage.open({ land: { height: (x, z) => land.height(x, z) }, ground: (scene, world) => new CantonGround(scene, world, land, crew, sheets), lens: [0.3, 14000], ...(begun ? { hour: begun.hour, start: begun, mode: begun.mode } : { hour, start, mode }) });
  const hands = await outfit(stage), { belt, winch } = hands, { vehicle } = stage, { min, max } = vehicle.extent;
  winch.hitch({ kind: 'loose', at: new THREE.Vector3(), body: vehicle.chassis, local: new THREE.Vector3(0, min.y + 0.62, max.z + 0.02), collider: vehicle.chassis.collider(0), name: 'au pare-chocs', drum: true, shy: true });
  const gear = { belt, winch, hands, talk: new Talk(stage), objective: new Objective(stage) }, canton = new Canton(stage, country, gear), story = begun && First ? await First.open(stage, canton, gear, begun, !!step) : null;

  const panel = new Panel('Le premier canton'), veil = document.createElement('div');
  veil.style.cssText = 'position:fixed;inset:0;background:#1c1410;opacity:0;transition:opacity .25s;pointer-events:none;z-index:4';
  document.body.append(veil);
  let busy = false;
  /** He is put down a metre above the ground: brought to it at once, or the first image shows a truck in the air. */
  const touchDown = () => {
    const at = new THREE.Vector3(), wheels = ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR'].map((name) => vehicle.body.getObjectByName(name)).filter((one) => !!one), t = vehicle.chassis.translation();
    if (!wheels.length) return;
    const size = new THREE.Box3().setFromObject(wheels[0]), radius = (size.max.y - size.min.y) / 2;
    let gap = Infinity;
    for (const wheel of wheels) { wheel.getWorldPosition(at); gap = Math.min(gap, at.y - radius - (stage.ground.deck(at.x, at.z, at.y) ?? stage.ground.height(at.x, at.z))); }
    if (gap < 0.05 || gap > 2) return;
    vehicle.chassis.setTranslation({ x: t.x, y: t.y - gap + 0.02, z: t.z }, true);
    vehicle.capture(); vehicle.capture(); vehicle.sync(1);
    if (!stage.hero.out) stage.focus.copy(vehicle.body.position);
  };
  /** To a place by the road that passes there, or on the spot. The picture comes back once all is there. */
  const go = async (x: number, z: number, heading: number, y?: number, built = false, truck?: Lookout['truck']) => {
    if (busy) return;
    busy = true;
    veil.style.opacity = '1';
    await new Promise((next) => setTimeout(next, 260));
    const set = () => {
      if (stage.mode === 'orbit') stage.orbit.look(x, z, 90, heading + Math.PI, 0.22, y);
      else if (truck && stage.mode === 'walk') { stage.place(...truck); stage.putPete(x, z, heading, y); }
      else { stage.place(x, z, heading, y); touchDown(); if (stage.mode === 'walk') stage.putPete(x + 2.4 * Math.cos(heading), z - 2.4 * Math.sin(heading), heading, y); }
    };
    set();
    // What is to hold it is not there yet, and the truck stays where nothing holds it: the country comes first.
    if (built) stage.focus.set(x, y!, z);
    await canton.settle();
    if (built) { set(); await canton.settle(); }
    veil.style.opacity = '0';
    busy = false;
  };
  const toPlace = (id: string) => {
    const place = PLACES.find((one) => one.id === id)!, road = land.roads.nearest(place.x, place.z), gate = GATES[id];
    if (id === 'garage') return go(start.x, start.z, home.heading);
    if (gate) return go(gate[0], gate[1], gate[2], gate[3], gate[3] !== undefined);
    return go(road.x, road.z, Math.atan2(place.x - road.x, place.z - road.z), road.y);
  };
  const toView = (id: string) => {
    const view = LOOKOUTS.find((one) => one.id === id)!, seen = PLACES.find((p) => p.id === view.sees[0]);
    let { y } = view, bridge = false;
    // The highest road that passes there: on a bridge, not under it.
    if (y === undefined) for (const near of land.roads.around(view.x, view.z)) if (Math.abs(near.gap) < 9 && near.road.kind !== 'rail' && near.y > (y ?? -Infinity)) { y = near.y; bridge = near.span > 0; }
    return go(view.x, view.z, view.look ?? (seen ? Math.atan2(seen.x - view.x, seen.z - view.z) : 0), y, view.y !== undefined || bridge, view.truck);
  };
  panel.group('Regarder');
  modeButtons(panel, stage, begun?.mode ?? mode);
  hourSlide(panel, stage, begun?.hour ?? hour);
  panel.group('Aller à');
  for (const { id, name } of PLACES) panel.button(name, () => void toPlace(id));
  panel.group('Points de vue');
  for (const { id, name } of LOOKOUTS) panel.button(name, () => void toView(id));
  panel.group('La première livraison');
  for (const [id, name] of [['call', 'Le téléphone'], ['road', 'La route'], ['relay', 'Le relais'], ['after', 'La fournée'], ['round', 'La tournée du pain']]) panel.button(name, () => { location.search = `?canton-lab&step=${id}`; });
  if (story) panel.root.classList.add('folded');
  panel.group('Partie');
  panel.button('Oublier ce qui a été réparé', () => { Memory.forget(); localStorage.removeItem('jpl-canton-relay'); location.reload(); });
  // The ways through the two towns that have one, from the main road: for the checks. x, z, and how fast one may go, m/s.
  const along = (id: string, pace: number, back = false) => { const line = land.roads.line(id), list = Array.from({ length: Math.floor(line.long / 4) }, (_, k) => { const { x, z } = line.at(k * 4 + 2); return [x, z, pace]; }); return back ? list.reverse() : list; };
  const inside = (id: string, way: { length: number; at(s: number): { x: number; z: number } }, to: number, pace: number) => { const { x, z } = PLACES.find((one) => one.id === id)!; return Array.from({ length: Math.floor(to / 4) }, (_, k) => { const p = way.at(k * 4); return [x + p.x, z + p.z, pace]; }); };
  const routes = {
    balcons: () => [...along('route-des-balcons', 24), ...inside('balcons', cliffWay, cliffWay.length, 9).filter(([x]) => Math.abs(x - 1750) < 328).sort((a, b) => b[0] - a[0]), ...along('route-du-couchant', 20)],
    port: () => [...along('route-du-port', 24).slice(0, -1), ...inside('port-a-sec', harbourWay, 176, 6)],
  };
  Object.assign(window as object, { __lab: { story, routes, stage, canton, land, PLACES, LOOKOUTS, street: WAY, pace, go, toPlace, toView } });
  const wanted = query.get('place');
  if (!story && PLACES.some(({ id }) => id === wanted)) await toPlace(wanted!);
  else if (!story && LOOKOUTS.some(({ id }) => id === wanted)) await toView(wanted!);
  await canton.settle();
  story?.wake();
  touchDown();
  stage.run();
}
