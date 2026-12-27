import { CATEGORY_NAMES, createRealm, type Limit, LIMIT_NAMES, type Point, Progress, type Realm, REGION_NAMES, type RealmConfig } from '../../realm';
import { CARS } from '../../vehicle';
import type { Part } from '../contract';
import { Stage, type Mode } from '../stage';
import { hourSlide, modeButtons } from '../common';
import { asked, askedNumber, keep, Panel } from '../ui';
import { Crew } from './crew';
import { Limits, Marks, Ways } from './scenery';
import { View } from './view';

const SIGHT = 3400; // m
/** m beyond (or before) the line where one is turned back, and how far inside one comes to again. */
const STOP: Record<Limit, [at: number, back: number]> = { range: [-60, 260], rift: [10, 130], sandsea: [-80, 330], storm: [-70, 170], blight: [-60, 260], roots: [-10, 150] };
const REFUSALS: Record<Limit, string> = {
  range: 'Le massif ne se franchit pas.', rift: 'La faille est trop large.', sandsea: 'La mer de sable avale tout.', storm: 'La tempête vous a rendu.', blight: 'Le sol contaminé ne porte plus.', roots: 'Les racines ne laissent rien passer.',
};
const km = (m: number) => `${(m / 1000).toFixed(1).replace('.', ',')} km`;

export async function open(config: RealmConfig, at: Point): Promise<void> {
  // The places are found in another thread; an already closed map comes back at once.
  const crew = new Crew(2), closed = new Promise<RealmConfig>((done, fail) => { crew.onClosed = done; crew.onFail = (why) => fail(new Error(why)); });
  crew.open(config);
  const realm = createRealm(await closed), center = landing(realm, at), land = realm.landAt(center, SIGHT);
  // The squares of the ground are too coarse to carry a road far away: the ribbons of `Ways` do. The wheels still feel it.
  let painting = true;
  const feel = land.surface!;
  land.surface = (x, z) => { const s = feel(x, z); return painting ? { ...s, asphalt: 0, dirt: 0 } : s; };
  const mode = asked('mode', 'walk') as Mode, stage = await Stage.open({ land, hour: askedNumber('hour', 16.5), start: { x: 0, z: 0, heading: askedNumber('heading', facing(realm, center)) }, mode, car: (CARS.find((c) => c === asked('car', '')) ?? 'ranger'), shade: 60 });
  const { ground } = stage, follow = ground.follow.bind(ground);
  ground.follow = (eye, most) => { painting = true; const left = follow(eye, most); painting = false; return left; };
  painting = false;
  const ways = new Ways(stage, realm, center, SIGHT - 500), progress = new Progress(config.name);
  ways.fill();
  stage.add(ways);
  stage.add(new Marks(stage, realm, center, SIGHT));
  stage.add(new Limits(stage, realm, center));
  if (mode === 'orbit') stage.orbit.look(0, 0, askedNumber('far', 260), askedNumber('yaw', 0.6), askedNumber('pitch', 0.35));

  const here = (): Point => ({ x: stage.focus.x + center.x, z: stage.focus.z + center.z });
  const back = (from: Point = here()) => { keep('visit', null); keep('at', `${Math.round(from.x)},${Math.round(from.z)},${Math.max(0.05, askedNumber('zoom', 0.05))}`); location.reload(); };

  /** Somewhere else in the same world: the ground first, then the player. */
  let moving = false;
  const travel = async (to: Point, heading?: number, line = 'En route') => {
    const p = landing(realm, to), eye = { x: p.x - center.x, z: p.z - center.z };
    if (moving) return;
    moving = stage.paused = true; // (the picture would call the ground back to where the camera still is)
    stage.say(line);
    while (stage.ground.follow(eye, 30) > 0) await new Promise((next) => setTimeout(next));
    const turn = heading ?? facing(realm, p);
    stage.place(eye.x, eye.z, turn);
    if (stage.hero.out) stage.putPete(eye.x + 3 * Math.cos(turn), eye.z - 3 * Math.sin(turn), turn);
    if (stage.mode === 'orbit') stage.orbit.look(eye.x, eye.z);
    keep('visit', `${Math.round(p.x)},${Math.round(p.z)}`);
    moving = stage.paused = false;
  };

  const panel = new Panel('Carte du monde fini');
  panel.group('Visite');
  panel.button('Revenir à la carte (M)', () => back());
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey) back(); });
  const modes = modeButtons(panel, stage, mode);
  hourSlide(panel, stage, askedNumber('hour', 16.5));
  panel.group('Ici');
  const facts = panel.facts();
  panel.group('Aller à');
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Lieu');
  select.style.width = '100%';
  select.append(new Option('Choisir un lieu', ''), ...realm.places.map((p) => new Option(`${p.name} (${CATEGORY_NAMES[p.category].toLowerCase()})`, p.id)));
  select.addEventListener('change', () => { const p = realm.place(select.value); select.value = ''; select.blur(); if (p) void travel(entry(realm, p)); });
  panel.put(select);

  // The map in the corner: the same drawing, around the player.
  const corner = document.createElement('div');
  corner.id = 'realm-corner';
  document.body.append(corner);
  const view = new View(crew, corner, true), me = { x: center.x, z: center.z, heading: 0 };
  view.scale = 0.034;
  view.extent = realm.config;
  view.layers.regions = false;
  view.me = me;
  view.stageOf = (p) => progress.of(p.id);
  crew.onTile = () => view.touch();
  crew.onSheet = (sheet) => view.show(sheet);
  if (crew.sheet) view.show(crew.sheet);
  corner.title = 'Revenir à la carte';
  corner.addEventListener('click', () => back());

  let wait = 0, stay = '', stayed = 0, turned = 0;
  const watch: Part = {
    after() {
      if (moving || stage.mode === 'orbit') return;
      const p = here(), { distance, limit } = realm.border(p.x, p.z), [stop, inside] = STOP[limit];
      if (distance > stop) return;
      // Up the slope of the distance, until there is room again.
      const to = { ...p };
      for (let n = 0; n < 60 && realm.border(to.x, to.z).distance < inside; n++) { const g = inward(realm, to); to.x += g.x * 25; to.z += g.z * 25; }
      const g = inward(realm, to);
      turned++;
      void travel(to, Math.atan2(g.x, g.z), REFUSALS[limit]);
    },
    update(dt) {
      if ((wait -= dt) > 0) return;
      wait = 0.25;
      const orbiting = stage.mode === 'orbit', eye = orbiting ? stage.orbit.target : stage.focus, p = { x: eye.x + center.x, z: eye.z + center.z };
      me.x = p.x; me.z = p.z;
      me.heading = orbiting ? stage.orbit.yaw + Math.PI : stage.hero.out ? stage.hero.heading : stage.vehicle.drawnHeading;
      view.x = p.x; view.z = p.z;
      view.touch();
      const { distance, limit } = realm.border(p.x, p.z), near = realm.near(p.x, p.z, 6000).slice(0, 4);
      facts.textContent = [`${REGION_NAMES[realm.regionAt(p.x, p.z)]}, ${Math.round(realm.height(p.x, p.z))} m`, `${LIMIT_NAMES[limit]} à ${km(Math.max(0, distance))}`, ...near.map((n) => `${n.name} : ${km(Math.hypot(n.x - p.x, n.z - p.z))}`)].join('\n');
      if (orbiting) return;
      // Seen from close by, it is on the atlas; a moment inside, and one has been there.
      const [first] = near;
      if (!first) return;
      const gap = Math.hypot(first.x - p.x, first.z - p.z);
      if (gap < first.radius + 220 && progress.reach(first.id, 1)) stage.say(`Découvert : ${first.name}`);
      stayed = gap < first.radius && stay === first.id ? stayed + 0.25 : 0;
      stay = first.id;
      if (stayed > 5) progress.reach(first.id, 2);
      if (modes && stage.mode !== shownMode) { shownMode = stage.mode; modes.set(shownMode); }
    },
  };
  let shownMode: Mode = mode;
  stage.add(watch);
  (window as unknown as { __lab: object }).__lab = { stage, realm, center, height: land.height, travel, here, progress, view, crew, get turned() { return turned; } };
  stage.run();
}

/** Towards the middle, at right angles to the line. */
function inward(realm: Realm, { x, z }: Point): Point {
  const d = (a: number, b: number) => realm.border(x + a, z + b).distance, u = d(40, 0) - d(-40, 0), v = d(0, 40) - d(0, -40), long = Math.hypot(u, v) || 1;
  return { x: u / long, z: v / long };
}
/** Where one can stand: inside, and not on a wall. */
function landing(realm: Realm, { x, z }: Point): Point {
  const good = (a: number, b: number) => { const { distance, limit } = realm.border(a, b); return distance > STOP[limit][0] + 40 && Math.abs(realm.height(a + 3, b) - realm.height(a - 3, b)) + Math.abs(realm.height(a, b + 3) - realm.height(a, b - 3)) < 3.4; };
  for (let n = 0; n < 900; n++) { const r = 5 * Math.sqrt(n), a = x + r * Math.cos(n * 2.4), b = z + r * Math.sin(n * 2.4); if (good(a, b)) return { x: a, z: b }; }
  const to = { x, z };
  for (let n = 0; n < 400 && realm.border(to.x, to.z).distance < 300; n++) { const g = inward(realm, to); to.x += g.x * 40; to.z += g.z * 40; }
  return to;
}
/** Outside a town, on its road when there is one, rather than in the middle of what will be built. */
function entry(realm: Realm, p: { x: number; z: number; radius: number }): Point {
  const { roads } = realm, v = roads.find(p.x, p.z, p.radius + 400, -1, (n) => Math.hypot(roads.xs[n] - p.x, roads.zs[n] - p.z) > p.radius * 0.6 + 12);
  return v >= 0 ? { x: roads.xs[v], z: roads.zs[v] } : { x: p.x + p.radius * 0.6 + 12, z: p.z };
}
/** Towards the closest place, or the middle of the realm. */
function facing(realm: Realm, { x, z }: Point): number {
  const to = realm.near(x, z, 4000).find((p) => Math.hypot(p.x - x, p.z - z) > 60) ?? { x: 0, z: 0 };
  return Math.atan2(to.x - x, to.z - z);
}
